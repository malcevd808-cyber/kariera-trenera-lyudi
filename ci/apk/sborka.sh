#!/bin/bash
# bash ci/apk/sborka.sh <папка итога>: из game/dist делает APK. Настоящего ключа тут нет: выходит неподписанный APK,
# а для пробы на эмуляторе второй, с одноразовым ключом
set -eu
O=$1; D=$(cd "$(dirname "$0")" && pwd); BT=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1); PL=$(ls -d "$ANDROID_HOME"/platforms/android-3[0-9]* | sort -V | tail -1); B=$(mktemp -d)
echo "инструменты $BT, платформа $PL"
mkdir -p $B/a $B/c $B/d; cp -r game/dist $B/a/www
javac -nowarn --release 8 -cp "$PL/android.jar" -d $B/c $(find $D/src -name '*.java') 2>&1 | grep -v '^warning\|^Note' || true
$BT/d8 --release --min-api 26 --lib "$PL/android.jar" --output $B/d $(find $B/c -name '*.class')
$BT/aapt2 compile --dir $D/res -o $B/res.zip
for v in vypusk proba; do
  X=; [ $v = proba ] && X=--debug-mode
  $BT/aapt2 link $X -o $B/$v.apk -I "$PL/android.jar" --manifest $D/AndroidManifest.xml -A $B/a --auto-add-overlay --min-sdk-version 26 --target-sdk-version 34 --version-code "${VC:-1}" --version-name "${VN:-проба}" -0 webp -0 mp3 -0 woff2 $B/res.zip
  (cd $B/d && zip -q ../$v.apk classes.dex); $BT/zipalign -p -f 4 $B/$v.apk $B/$v-r.apk
done
openssl req -x509 -newkey rsa:2048 -nodes -keyout $B/k.pem -outform DER -out $B/k.der -days 30 -subj /CN=odnorazovyy 2>/dev/null
python3 $D/podpis.py $B/k.pem $B/k.der $B/proba-r.apk $O/../proba-test.apk
$BT/apksigner verify --verbose --min-sdk-version 26 $O/../proba-test.apk | head -8
rm -f $B/k.pem; cp $B/vypusk-r.apk $O/proba-bez-podpisi.apk; $BT/aapt2 dump badging $O/proba-bez-podpisi.apk | grep -v "^supports\|^densities\|^locales" | head -14; ls -la $O
