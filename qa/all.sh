#!/bin/zsh
# Page checks, one browser at a time, against the bundle in this folder only.
# Usage: qa/all.sh [names]   Example: qa/all.sh library sidebar
cd "$(dirname "$0")/.."
export CHALKPATH_APP="$PWD/qa/Chalkpath.app"
names=("$@")
if (( ! $#names ));then names=(builds document connector themes sizes library links sidebar interactions restore stress follow passage-label check play);fi
failed=0
for name in $names;do
 start=$SECONDS
 if python3 qa/$name.py >qa/$name.log 2>&1;then result=PASS;else result=FAIL;failed=1;fi
 echo "$result $name $((SECONDS-start))s"
 if [[ $result == FAIL ]];then tail -n 12 qa/$name.log;fi
done
exit $failed
