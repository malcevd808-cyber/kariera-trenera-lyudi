#!/bin/bash
# bash ci/apk/emul.sh <apk> <папка итога>: ставит APK на Android 13 размером с планшет, играет и снимает экран
set -u
A=$1; O=$2; D=$(cd "$(dirname "$0")" && pwd); SM=$ANDROID_HOME/cmdline-tools/latest/bin; export ANDROID_AVD_HOME=$HOME/.android/avd; mkdir -p $ANDROID_AVD_HOME; export PATH=$PATH:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator
echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666", OPTIONS+="static_node=kvm"' | sudo tee /etc/udev/rules.d/99-kvm.rules >/dev/null; sudo udevadm control --reload-rules; sudo udevadm trigger --name-match=kvm; ls -la /dev/kvm
I='system-images;android-33;google_apis;x86_64'
# лицензии не принимаем: если образу нужна новая, установка остановится здесь
$SM/sdkmanager emulator platform-tools "$I" </dev/null 2>&1 | grep -v '^\[' | tail -5
[ -d "$ANDROID_HOME/system-images/android-33" ] || { echo 'образа Android нет'; exit 3; }
echo no | $SM/avdmanager create avd -f -n t -k "$I" 2>&1 | tail -3; C=${ANDROID_AVD_HOME:-$HOME/.android/avd}/t.avd/config.ini; [ -f "$C" ] || C=$(find / -path '*t.avd/config.ini' 2>/dev/null | head -1)
printf 'hw.lcd.width=800\nhw.lcd.height=1280\nhw.lcd.density=160\nhw.ramSize=4096\nhw.gpu.enabled=yes\nhw.keyboard=yes\ndisk.dataPartition.size=4G\n' >> "$C"
echo "образ: $(ls "$ANDROID_HOME/system-images/android-33"/*/* | tr '\n' ' ')"; $SM/avdmanager list avd 2>&1 | tail -6; tail -8 "$C"
emulator -avd t -no-window -no-audio -no-boot-anim -no-snapshot -no-metrics -gpu swiftshader_indirect -cores 4 -memory 4096 >/tmp/emu.txt 2>&1 & EP=$!
for i in $(seq 100); do
  kill -0 $EP 2>/dev/null || { echo 'эмулятор закрылся:'; tail -40 /tmp/emu.txt; exit 4; }
  [ "$(timeout 10 adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ] && break; sleep 4
done
[ "$(timeout 10 adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ] || { echo 'Android не загрузился за 7 минут:'; tail -40 /tmp/emu.txt; exit 5; }
echo "Android $(adb shell getprop ro.build.version.release), загрузка $SECONDS с"
adb shell settings put global window_animation_scale 0; adb shell settings put secure immersive_mode_confirmations confirmed
for i in 1 2 3; do timeout 180 adb install -r "$A" && break; sleep 10; done
timeout 780 node "$D/igra.mjs" "$O"; c=$?; [ $c = 124 ] && { echo "проба не уложилась в 13 минут"; adb exec-out screencap -p > $O/9-konec.png; }
timeout 30 adb logcat -d -b crash | tail -30 > $O/crash.txt; timeout 30 adb logcat -d | grep -i 'chromium\|kariera' | tail -150 > $O/logcat.txt; tail -5 /tmp/emu.txt; timeout 10 adb emu kill >/dev/null 2>&1; exit $c
