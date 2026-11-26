#!/usr/bin/env bash
# End-to-end API smoke test: create → join → status → reroll → reveal.
set -u
B=${BASE:-http://localhost:3000}
j() { curl -s -X POST -H 'content-type: application/json' "$@"; }
act() { printf '{"token":"%s","action":"%s"}' "$2" "$3" > /tmp/.sm_body.$$; j "$B/api/rooms/$CODE/players/$1" --data @/tmp/.sm_body.$$ "${@:4}"; }
actcode() { act "$1" "$2" "$3" -o /dev/null -w '%{http_code}'; }
reveal() { printf '{"hostToken":"%s"}' "$1" > /tmp/.sm_body.$$; j "$B/api/rooms/$CODE/reveal" --data @/tmp/.sm_body.$$ "${@:2}"; }
pass=0; fail=0
check() { if [ "$2" = "$3" ]; then echo "PASS $1"; pass=$((pass+1)); else echo "FAIL $1 (got: $2, want: $3)"; fail=$((fail+1)); fi; }
jqv() { node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const o=JSON.parse(s);const v=('"$1"');console.log(typeof v==="object"?JSON.stringify(v):v)})'; }

R=$(j "$B/api/rooms" -d '{"tableName":"The Johnson Table","hostName":"Mom"}')
CODE=$(echo "$R" | jqv o.code); HT=$(echo "$R" | jqv o.hostToken); HID=$(echo "$R" | jqv o.playerId); HTOK=$(echo "$R" | jqv o.playerToken)
check "create returns 5-char code" "${#CODE}" 5

A=$(j "$B/api/rooms/$CODE/join" -d '{"name":"  Uncle Bob  "}'); AID=$(echo "$A" | jqv o.playerId); ATOK=$(echo "$A" | jqv o.playerToken)
C=$(j "$B/api/rooms/$CODE/join" -d '{"name":"Cousin Amy"}'); CID=$(echo "$C" | jqv o.playerId); CTOK=$(echo "$C" | jqv o.playerToken)
check "join empty name -> 400" "$(j -o /dev/null -w '%{http_code}' "$B/api/rooms/$CODE/join" -d '{"name":"   "}')" 400
check "join 21-char name -> 400" "$(j -o /dev/null -w '%{http_code}' "$B/api/rooms/$CODE/join" -d '{"name":"aaaaaaaaaaaaaaaaaaaaa"}')" 400

PUB=$(curl -s "$B/api/rooms/$CODE")
check "public playerCount" "$(echo "$PUB" | jqv o.playerCount)" 3
check "name trimmed" "$(echo "$PUB" | jqv 'o.players[1].name')" "Uncle Bob"
check "no missions before reveal" "$(echo "$PUB" | jqv 'o.players.some(p=>p.mission||p.status)')" false
check "no tokens leaked (public)" "$(echo "$PUB" | grep -c -e "$HT" -e "$ATOK" -e "$HTOK")" 0
check "no me without token" "$(echo "$PUB" | jqv '"me" in o')" false

ME=$(curl -s "$B/api/rooms/$CODE?playerId=$AID&token=$ATOK")
M1=$(echo "$ME" | jqv o.me.mission.id)
check "me returned with token" "$(echo "$ME" | jqv o.me.id)" "$AID"
check "own view leaks no other tokens" "$(echo "$ME" | grep -c -e "$HT" -e "$HTOK" -e "$CTOK")" 0
check "wrong token -> no me" "$(curl -s "$B/api/rooms/$CODE?playerId=$AID&token=nope" | jqv '"me" in o')" false
MIDS=$(for p in "$HID:$HTOK" "$AID:$ATOK" "$CID:$CTOK"; do curl -s "$B/api/rooms/$CODE?playerId=${p%%:*}&token=${p##*:}" | jqv o.me.mission.id; done | sort -u | wc -l | tr -d ' ')
check "3 distinct missions" "$MIDS" 3

check "status done" "$(act $HID $HTOK done | jqv o.ok)" true
check "status caught" "$(act $CID $CTOK caught | jqv o.ok)" true
check "undo -> pending" "$(act $CID $CTOK pending | jqv o.ok)" true
check "caught again" "$(act $CID $CTOK caught | jqv o.ok)" true
check "other's token -> 403" "$(actcode $HID $ATOK caught)" 403
check "bad action -> 400" "$(actcode $AID $ATOK win)" 400

check "reroll ok" "$(act $AID $ATOK reroll | jqv o.ok)" true
ME2=$(curl -s "$B/api/rooms/$CODE?playerId=$AID&token=$ATOK")
check "reroll changed mission" "$([ "$(echo "$ME2" | jqv o.me.mission.id)" != "$M1" ] && echo yes)" yes
check "rerolled flag" "$(echo "$ME2" | jqv o.me.rerolled)" true
check "2nd reroll -> 409" "$(actcode $AID $ATOK reroll)" 409

check "reveal by non-host -> 403" "$(reveal $ATOK -o /dev/null -w '%{http_code}')" 403
check "reveal by host" "$(reveal $HT | jqv o.ok)" true
REV=$(curl -s "$B/api/rooms/$CODE")
check "revealed status" "$(echo "$REV" | jqv o.status)" revealed
check "missions shown after reveal" "$(echo "$REV" | jqv 'o.players.every(p=>p.mission&&p.status)')" true
check "statuses" "$(echo "$REV" | jqv 'o.players.map(p=>p.status).join(",")')" "done,pending,caught"
check "no tokens leaked (revealed)" "$(echo "$REV" | grep -c -e "$HT" -e "$ATOK" -e "$HTOK" -e "$CTOK")" 0
check "join after reveal -> 409" "$(j -o /dev/null -w '%{http_code}' "$B/api/rooms/$CODE/join" -d '{"name":"Late"}')" 409
check "status after reveal -> 409" "$(actcode $AID $ATOK done)" 409
check "unknown room -> 404" "$(curl -s -o /dev/null -w '%{http_code}' "$B/api/rooms/ZZZZZ")" 404
check "og image 200 png" "$(curl -s -o /dev/null -w '%{http_code} %{content_type}' "$B/api/og?code=$CODE")" "200 image/png"

rm -f /tmp/.sm_body.$$
echo "ROOM=$CODE  passed=$pass failed=$fail"
[ "$fail" = 0 ]
