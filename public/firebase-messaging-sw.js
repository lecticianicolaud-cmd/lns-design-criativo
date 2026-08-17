importScripts('https://www.gstatic.com/firebasejs/10.8.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.8.0/firebase-messaging-compat.js');

// Initialize Firebase App inside Service Worker
firebase.initializeApp({
  projectId: "cobalt-firefly-218qq",
  appId: "1:455121398817:web:6bcc62de94204067774760",
  apiKey: "AIzaSyBXAlor_jrZ9h9nt4wCczKJy77tI9vUVmw",
  authDomain: "cobalt-firefly-218qq.firebaseapp.com",
  messagingSenderId: "455121398817",
  storageBucket: "cobalt-firefly-218qq.firebasestorage.app"
});

const messaging = firebase.messaging();

// Handle background push notifications
messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);
  const notificationTitle = payload.notification?.title || '🚨 LNS Creative Studio - Notificação Admin';
  const notificationOptions = {
    body: payload.notification?.body || 'Novo orçamento ou registo de cliente detetado no Firestore!',
    icon: '/favicon.png',
    badge: '/favicon.png',
    data: payload.data,
    vibrate: [200, 100, 200]
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
