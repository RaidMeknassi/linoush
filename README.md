# لينوش

## [▶ العب الآن](https://raidmeknassi.github.io/linoush/)

لعبة جماعية عربية: اكتب جوابًا كاذبًا، اخدع أصحابك، واكشف الحقيقة. كل لاعب من هاتفه، بلا حسابات.

- **إضافة أسئلة:** افتح `js/questions.js` وأضف سطرًا: `السؤال | الجواب | كذبة | كذبة | كذبة`
- **قواعد النقاط والوقت:** `js/engine.js`
- **الشخصيات والرقصات:** المصدر في `src/chars.js`، ويُجمَّع مع three.js (رخصة MIT) إلى `js/chars.min.js`
- **الألوان والخطوط:** `css/style.css`

هاتف المضيف يدير الغرفة، والهواتف تتصل عبر وسطاء MQTT عامّين ومجانيين (`js/net.js`).
الخطوط: Lalezar وReadex Pro (رخصة OFL). المكتبات: MQTT.js وqrcode-generator (رخصة MIT).

الصور من [ويكيميديا كومنز](https://commons.wikimedia.org) برخص حرة، ورابط المصدر يظهر تحت كل صورة عند الكشف. الأعلام من flag-icons (رخصة MIT).

شخصية «الأشقر» مبنية على [caracter](https://sketchfab.com/3d-models/caracter-b0267b661fda4c1e8f5271ccb4761dc6) للفنان taeemtasbi، رخصة CC BY 4.0، مع تعديلات: تخفيف النموذج وإضافة هيكل عظمي. الرقصات المسجّلة من مكتبة CMU Graphics Lab Motion Capture (mocap.cs.cmu.edu).
