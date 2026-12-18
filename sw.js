
importScripts(
  "https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js"
);

importScripts(
  "https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js"
);

firebase.initializeApp({
  apiKey: "AIzaSyCuNSAzWntoR2gunuv_B_8uRpziC0T0JiU",
  authDomain: "cuidador-web-12283.firebaseapp.com",
  projectId: "cuidador-web-12283",
  storageBucket: "cuidador-web-12283.firebasestorage.app",
  messagingSenderId: "144616691075",
  appId: "1:144616691075:web:a8df3c85f693ff541092b6"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const title =
    payload.notification?.title || "CUIDADOR";

  const options = {
    body:
      payload.notification?.body ||
      "Hay una nueva solicitud de asistencia.",
    icon: "./icons/icon-192.png",
    data: { url: "./" },
    tag: "cuidador-aviso"
  };

  self.registration.showNotification(title, options);
});

self.addEventListener("install", event => {
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("notificationclick", event => {
  event.notification.close();

  const url = event.notification.data?.url || "./";

  event.waitUntil(
    clients.openWindow(url)
  );
});
