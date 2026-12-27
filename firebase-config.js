/* Вход через Google, поиск людей и модерация Voxelify (по желанию).
   Если ничего не менять, профили работают только на этом устройстве.
   Чтобы включить, создайте бесплатный проект Firebase и вставьте его настройки ниже
   (по шагам: README → «Google sign-in (optional)»). Эти ключи открытые: они только называют проект;
   кто что может менять, решают правила Firestore из README. */
window.VX_FIREBASE = {
  apiKey: "AIzaSyDIrFFuT5JXkkKmiHxgYPvAL0BDsSE4GEc",
  authDomain: "v0xelify.firebaseapp.com",
  projectId: "v0xelify",
  appId: "1:314972614015:web:2c8d828b049c0008637e4a"
};
/* Владелец сайта: этой почте Google открыты инструменты админа (галочки, SCAM, баны).
   Ту же почту впишите в правила Firestore (README): по-настоящему защищают именно они. */
window.VX_OWNER_EMAIL = "wisperplay2010@gmail.com";
/* Пример:
window.VX_FIREBASE = {
  apiKey: "AIza...",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project",
  appId: "1:1234567890:web:abcdef"
};
window.VX_OWNER_EMAIL = "you@gmail.com";
*/
