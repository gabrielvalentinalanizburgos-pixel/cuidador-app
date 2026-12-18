
const $ = (id) => document.getElementById(id);

// =====================================
// 1. CONFIGURACIÓN DE FIREBASE
// =====================================

const firebaseConfig = {
  apiKey: "AIzaSyCuNSAzWntoR2gunuv_B_8uRpziC0TJiU",
  authDomain: "cuidador-web-12283.firebaseapp.com",
  projectId: "cuidador-web-12283",
  storageBucket: "cuidador-web-12283.firebasestorage.app",
  messagingSenderId: "144616691075",
  appId: "1:144616691075:web:a8df3c85f693ff541092b6",
  measurementId: "G-EJ0RH096VT"
};

const vapidKey =
  "BHEt5zRCDTnYMss16hDqTz0q3XlnSRMz5scKbx5J1-3je7iXeEAiczn7BgI-9Y3SzcZq9HVvooY6p64MZa_OKDg";

firebase.initializeApp(firebaseConfig);

const auth = firebase.auth();
const db = firebase.firestore();

const authReady = auth.signInAnonymously();

let messaging = null;
let swRegistration = null;

// =====================================
// 2. DATOS DE LA APLICACIÓN
// =====================================

const NEEDS = [
  "Agua",
  "Comida",
  "Pis",
  "Popó",
  "Dolor",
  "Cambiar posición",
  "Ayuda",
  "Otro"
];

const defaults = {
  profiles: ["Miguel"],
  caregivers: [],
  history: [],
  selected: "Miguel"
};

let data = load();

function load() {
  try {
    const saved = JSON.parse(
      localStorage.getItem("cuidador-data") || "{}"
    );

    return {
      ...defaults,
      ...saved,
      profiles: Array.isArray(saved.profiles)
        ? saved.profiles
        : defaults.profiles,
      caregivers: Array.isArray(saved.caregivers)
        ? saved.caregivers
        : [],
      history: Array.isArray(saved.history)
        ? saved.history
        : []
    };
  } catch (error) {
    console.error("Error al cargar datos:", error);
    return { ...defaults };
  }
}

function save() {
  localStorage.setItem(
    "cuidador-data",
    JSON.stringify(data)
  );

  render();
}

// =====================================
// 3. SEGURIDAD DE TEXTO
// =====================================

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

// =====================================
// 4. MOSTRAR INFORMACIÓN
// =====================================

function render() {
  if ($("profileSelect")) {
    $("profileSelect").innerHTML =
      data.profiles.map(person => `
        <option value="${escapeHtml(person)}"
          ${person === data.selected ? "selected" : ""}>
          ${escapeHtml(person)}
        </option>
      `).join("");
  }

  if ($("profilesList")) {
    $("profilesList").innerHTML =
      data.profiles.map(person => `
        <li>
          <span>${escapeHtml(person)}</span>
          ${data.profiles.length > 1
            ? `<button type="button"
                data-remove-profile="${escapeHtml(person)}">
                Quitar
              </button>`
            : ""}
        </li>
      `).join("");
  }

  if ($("caregiversList")) {
    $("caregiversList").innerHTML =
      data.caregivers.map((caregiver, index) => `
        <li>
          <span>
            ${escapeHtml(caregiver.name)}
            · ${escapeHtml(caregiver.phone)}
          </span>
          <button type="button"
            data-remove-caregiver="${index}">
            Quitar
          </button>
        </li>
      `).join("") ||
      "<li>Todavía no hay familiares agregados.</li>";
  }

  if ($("historyList")) {
    $("historyList").innerHTML =
      data.history.slice(0, 8).map(item => `
        <li>
          <strong>
            ${escapeHtml(item.person)}
            necesita: ${escapeHtml(item.need)}
          </strong>
          <small>
            ${new Date(item.time).toLocaleString("es-AR")}
          </small>
        </li>
      `).join("") ||
      "<li>Aún no hay pedidos.</li>";
  }
}

// =====================================
// 5. SONIDO Y VIBRACIÓN
// =====================================

function beep() {
  try {
    const AudioContext =
      window.AudioContext || window.webkitAudioContext;

    if (!AudioContext) return;

    const context = new AudioContext();
    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.type = "sine";
    oscillator.frequency.value = 880;

    gain.gain.setValueAtTime(0.001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.18,
      context.currentTime + 0.02
    );
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      context.currentTime + 0.28
    );

    oscillator.connect(gain);
    gain.connect(context.destination);

    oscillator.start();
    oscillator.stop(context.currentTime + 0.3);

    oscillator.onended = () => context.close();

  } catch (error) {
    console.error("Error de sonido:", error);
  }
}

// =====================================
// 6. NOTIFICACIÓN LOCAL
// =====================================

function sendLocalNotification(person, need) {
  if (
    "Notification" in window &&
    Notification.permission === "granted"
  ) {
    try {
      new Notification(`${person}: ${need}`, {
        body: `${person} necesita ${need.toLowerCase()}.`
      });
    } catch (error) {
      console.error("Notificación local:", error);
    }
  }
}

// =====================================
// 7. ENVIAR SOLICITUD A FIREBASE
// =====================================

async function request(need) {
  try {
    await authReady;

    const person = data.selected || "Persona";

    if (navigator.vibrate) {
      navigator.vibrate([180, 70, 180]);
    }

    beep();

    const item = {
      person: person,
      need: need,
      time: new Date().toISOString()
    };

    data.history.unshift(item);
    data.history = data.history.slice(0, 50);

    save();

    if ($("status")) {
      $("status").textContent =
        `${person} necesita ${need.toLowerCase()}.`;
    }

    sendLocalNotification(person, need);

    await db.collection("Solicitudes").add({
      Persona: person,
      Tipo: need,
      Estado: "Pendiente",
      atendidoPor: "",
      Fecha: firebase.firestore.FieldValue.serverTimestamp()
    });

    if ($("status")) {
      $("status").textContent =
        "Solicitud enviada correctamente.";
    }

  } catch (error) {
    console.error("Error al enviar solicitud:", error);

    if ($("status")) {
      $("status").textContent =
        "Error al enviar la solicitud: " + error.message;
    }
  }
}

// =====================================
// 8. NOTIFICACIONES PUSH
// =====================================

async function askNotification() {
  try {
    if (
      !("Notification" in window) ||
      !("serviceWorker" in navigator)
    ) {
      $("permissionStatus").textContent =
        "Este navegador no admite notificaciones push.";
      return;
    }

    const permission =
      await Notification.requestPermission();

    if (permission !== "granted") {
      $("permissionStatus").textContent =
        "No se concedió permiso para notificaciones.";
      return;
    }

    $("permissionStatus").textContent =
      "Conectando dispositivo...";

    await authReady;

    const supported =
      await firebase.messaging.isSupported();

    if (!supported) {
      throw new Error(
        "Este navegador no admite Firebase Messaging."
      );
    }

    messaging = firebase.messaging();

    if (!swRegistration) {
      swRegistration =
        await navigator.serviceWorker.register("./sw.js");
    }

    const token = await messaging.getToken({
      vapidKey: vapidKey,
      serviceWorkerRegistration: swRegistration
    });

    if (!token) {
      throw new Error("Firebase no generó un token.");
    }

    const uid = auth.currentUser.uid;

    await db.collection("DispositivosPendientes")
      .doc(uid)
      .set({
        token: token,
        creado: firebase.firestore.FieldValue.serverTimestamp()
      });

    $("permissionStatus").textContent =
      "Dispositivo registrado. Pendiente de autorización.";

  } catch (error) {
    console.error("Error de notificaciones:", error);

    if ($("permissionStatus")) {
      $("permissionStatus").textContent =
        "Error: " + error.message;
    }
  }
}

// =====================================
// 9. CAMBIAR DE PANTALLA
// =====================================

function showSettings() {
  $("settingsView")?.classList.remove("hidden");
  $("homeView")?.classList.add("hidden");
}

function showHome() {
  $("settingsView")?.classList.add("hidden");
  $("homeView")?.classList.remove("hidden");
}

// =====================================
// 10. ACTIVAR BOTONES Y FORMULARIOS
// =====================================

function initializeApp() {

  // Botones de necesidades
  document.querySelectorAll(".need").forEach(button => {
    button.addEventListener("click", () => {
      request(button.dataset.need);
    });
  });

  // Seleccionar persona
  $("profileSelect")?.addEventListener("change", event => {
    data.selected = event.target.value;
    save();
  });

  // Abrir configuración
  $("addProfileBtn")?.addEventListener("click", showSettings);
  $("settingsBtn")?.addEventListener("click", showSettings);

  // Volver al inicio
  $("backBtn")?.addEventListener("click", showHome);

  // Agregar persona
  $("profileForm")?.addEventListener("submit", event => {
    event.preventDefault();

    const name = $("profileName").value.trim();

    if (!name) return;

    if (data.profiles.includes(name)) {
      alert("Esa persona ya está registrada.");
      return;
    }

    data.profiles.push(name);
    data.selected = name;

    save();

    $("profileName").value = "";
  });

  // Agregar cuidador
  $("caregiverForm")?.addEventListener("submit", event => {
    event.preventDefault();

    const name = $("caregiverName").value.trim();
    const phone = $("caregiverPhone").value.trim();

    if (!name || !phone) {
      alert("Completá el nombre y el teléfono.");
      return;
    }

    data.caregivers.push({
      name: name,
      phone: phone
    });

    save();

    $("caregiverName").value = "";
    $("caregiverPhone").value = "";
  });

  // Eliminar persona
  $("profilesList")?.addEventListener("click", event => {
    const person =
      event.target.dataset.removeProfile;

    if (!person) return;

    data.profiles =
      data.profiles.filter(item => item !== person);

    if (data.selected === person) {
      data.selected = data.profiles[0];
    }

    save();
  });

  // Eliminar cuidador
  $("caregiversList")?.addEventListener("click", event => {
    const index =
      event.target.dataset.removeCaregiver;

    if (index === undefined) return;

    data.caregivers.splice(Number(index), 1);

    save();
  });

  // Permiso de notificaciones
  $("notifyPermissionBtn")?.addEventListener(
    "click",
    askNotification
  );

  // Registrar Service Worker
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js")
      .then(registration => {
        swRegistration = registration;
        console.log("Service Worker registrado.");
      })
      .catch(error => {
        console.error(
          "Error al registrar Service Worker:",
          error
        );
      });
  }

  render();

  console.log("CUIDADOR iniciado correctamente.");
}

// =====================================
// 11. INICIAR APLICACIÓN
// =====================================

if (document.readyState === "loading") {
  document.addEventListener(
    "DOMContentLoaded",
    initializeApp
  );
} else {
  initializeApp();
}

