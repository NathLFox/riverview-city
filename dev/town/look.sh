# picture of the plan: bash dev/town/look.sh
P="$(cygpath -m "$PWD")/dev"; "/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" --headless=new --user-data-dir="$P/rv/profplan" --hide-scrollbars --window-size=1650,1350 --screenshot="$P/rv/plan.png" "file:///$P/town/plan.svg" > /dev/null 2>&1
