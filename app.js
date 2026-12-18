const $ = (id) => document.getElementById(id);
// CONEXIÓN CON FIREBASE
const vapidKey = "BHEt5zRCDTnYMss16hDqTz0q3XlnSRMz5scKbx5J1-3je7iXeEAiczn7BgI-9Y3SzcZq9HVvooY6p64MZa_OKDg";
  authDomain: "cuidador-web-12283.firebaseapp.com",
  projectId: "cuidador-web-12283",
  storageBucket: "cuidador-web-12283.firebasestorage.app",
  messagingSenderId: "144616691075",
  appId: "1:144616691075:web:a8df3c85f693ff541092b6",
  measurementId: "G-EJ0RH096VT"
};

firebase.initializeApp(firebaseConfig);

const authReady = firebase.auth().signInAnonymously();
const db = firebase.firestore();
const messaging = firebase.messaging();

const vapidKey = "BHEt5zRCDTnYMss16hDqTz0q3XlnSRMz5scKbx5J1-3je7iXeEAiczn7BgI-9Y3SzcZq9HVvooY6p64MZa_OKDg";
const NEEDS = ["Agua","Comida","Pis","Popó","Dolor","Cambiar posición","Ayuda","Otro"];
const defaults = {profiles:["Miguel"], caregivers:[], history:[], selected:"Miguel"};
let data = load();

function load(){try{return {...defaults,...JSON.parse(localStorage.getItem("cuidador-data")||"{}")}}catch{return {...defaults}}}
function save(){localStorage.setItem("cuidador-data",JSON.stringify(data));render()}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}

function render(){
  $("profileSelect").innerHTML=data.profiles.map(p=>`<option ${p===data.selected?"selected":""}>${escapeHtml(p)}</option>`).join("");
  $("profilesList").innerHTML=data.profiles.map(p=>`<li><span>${escapeHtml(p)}</span>${data.profiles.length>1?`<button data-remove-profile="${escapeHtml(p)}">Quitar</button>`:""}</li>`).join("");
  $("caregiversList").innerHTML=data.caregivers.map((c,i)=>`<li><span>${escapeHtml(c.name)} · ${escapeHtml(c.phone)}</span><button data-remove-caregiver="${i}">Quitar</button></li>`).join("")||"<li>Todavía no hay familiares agregados.</li>";
  $("historyList").innerHTML=data.history.slice(0,8).map(h=>`<li><strong>${escapeHtml(h.person)} necesita: ${escapeHtml(h.need)}</strong><small>${new Date(h.time).toLocaleString("es-AR")}</small></li>`).join("")||"<li>Aún no hay pedidos.</li>";
}
function beep(){
  try{const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)return;const ctx=new Ctx();const osc=ctx.createOscillator();const gain=ctx.createGain();osc.type="sine";osc.frequency.value=880;gain.gain.setValueAtTime(.001,ctx.currentTime);gain.gain.exponentialRampToValueAtTime(.18,ctx.currentTime+.02);gain.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.28);osc.connect(gain);gain.connect(ctx.destination);osc.start();osc.stop(ctx.currentTime+.3);osc.onended=()=>ctx.close()}catch(e){}
}

async function askNotification() {
  try {
    if (!("Notification" in window) ||
        !("serviceWorker" in navigator)) {
      $("permissionStatus").textContent =
        "Este navegador no admite notificaciones push.";
      return;
    }

    const permission = await Notification.requestPermission();

    if (permission !== "granted") {
      $("permissionStatus").textContent =
        "No se concedió permiso para notificaciones.";
      return;
    }

    $("permissionStatus").textContent =
      "Conectando dispositivo...";

    await authReady;

    const registration = await navigator.serviceWorker.ready;

    const token = await messaging.getToken({
      vapidKey: vapidKey,
      serviceWorkerRegistration: registration
    });

    if (!token) {
      throw new Error("Firebase no generó un token.");
    }

    const uid = firebase.auth().currentUser.uid;

    await db.collection("DispositivosPendientes")
      .doc(uid)
      .set({
        token: token,
        creado: firebase.firestore.FieldValue.serverTimestamp()
      });

    $("permissionStatus").textContent =
      "Dispositivo registrado. Pendiente de autorización.";

    console.log("Dispositivo registrado correctamente.");

  } catch (error) {
    console.error("Error al registrar dispositivo:", error);
    $("permissionStatus").textContent =
      "Error al registrar el dispositivo: " + error.message;
  }
}
  const person=data.selected||"Persona";
  if(navigator.vibrate)navigator.vibrate([180,70,180]);
  beep();
  const item={person,need,time:new Date().toISOString()};
  data.history.unshift(item);data.history=data.history.slice(0,50);save();
  $("status").textContent=`Aviso local: ${person} necesita ${need.toLowerCase()}.`;
  sendLocalNotification(person,need);
db.collection("Solicitudes").add({
  Persona: person,
  Tipo: need,
  Estado: "Pendiente",
  atendidoPor: "",
  Fecha: firebase.firestore.FieldValue.serverTimestamp()
})
.then(() => {
  $("status").textContent = "Solicitud enviada correctamente.";
})
.catch((error) => {
  console.error("Error Firebase:", error);
  $("status").textContent = "Error al enviar la solicitud.";
});
}
document.querySelectorAll(".need").forEach(b=>b.addEventListener("click",()=>request(b.dataset.need)));
$("profileSelect").addEventListener("change",e=>{data.selected=e.target.value;save()});
$("addProfileBtn").addEventListener("click",()=>{$("settingsView").classList.remove("hidden");$("homeView").classList.add("hidden");$("profileName").focus()});
$("settingsBtn").addEventListener("click",()=>{$("settingsView").classList.remove("hidden");$("homeView").classList.add("hidden")});
$("backBtn").addEventListener("click",()=>{$("settingsView").classList.add("hidden");$("homeView").classList.remove("hidden")});
$("profileForm").addEventListener("submit",e=>{e.preventDefault();const n=$("profileName").value.trim();if(n&&!data.profiles.includes(n)){data.profiles.push(n);data.selected=n;save();$("profileName").value=""}});
$("caregiverForm").addEventListener("submit",e=>{e.preventDefault();const name=$("caregiverName").value.trim(),phone=$("caregiverPhone").value.trim();if(name&&phone){data.caregivers.push({name,phone});save();$("caregiverName").value="";$("caregiverPhone").value=""}});
$("profilesList").addEventListener("click",e=>{const p=e.target.dataset.removeProfile;if(p){data.profiles=data.profiles.filter(x=>x!==p);if(data.selected===p)data.selected=data.profiles[0];save()}});
$("caregiversList").addEventListener("click",e=>{const i=e.target.dataset.removeCaregiver;if(i!==undefined){data.caregivers.splice(Number(i),1);save()}});
$("notifyPermissionBtn").addEventListener("click",askNotification);
if("serviceWorker" in navigator && location.protocol!=="file:"){navigator.serviceWorker.register("./sw.js").catch(()=>{})}
render();
