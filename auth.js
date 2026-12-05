// Autenticación y finalización de compra de GameZone (Firebase v10.12.2)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
    getAuth,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
    getDatabase,
    ref,
    push,
    set
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

const firebaseConfig = {
    apiKey: "AIzaSyD2kUFi1A5nd1MOeOOtPYeIwjgqpUltt7s",
    authDomain: "game-store-84064.firebaseapp.com",
    databaseURL: "https://game-store-84064-default-rtdb.firebaseio.com",
    projectId: "game-store-84064",
    storageBucket: "game-store-84064.firebasestorage.app",
    messagingSenderId: "575816770355",
    appId: "1:575816770355:web:229af6bfa6e5ebc8fcd446",
    measurementId: "G-DSXFREHBMY"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);

const formularioRegistro = document.getElementById("form-registro");
const formularioLogin = document.getElementById("form-login");
const formulariosCuenta = document.getElementById("formularios-cuenta");
const usuarioConectado = document.getElementById("usuario-conectado");
const emailUsuario = document.getElementById("email-usuario");
const mensajeCuenta = document.getElementById("mensaje-cuenta");
const mensajeCompra = document.getElementById("mensaje-compra");
const botonFinalizar = document.getElementById("boton-finalizar-compra");
const botonCerrarSesion = document.getElementById("boton-cerrar-sesion");

function mostrarMensaje(elemento, texto, esError = false) {
    elemento.textContent = texto;
    elemento.classList.toggle("error", esError);
    if (elemento === mensajeCompra) elemento.classList.remove("exito");
}

function mensajeError(error) {
    const errores = {
        "auth/email-already-in-use": "Ese correo ya tiene una cuenta. Iniciá sesión.",
        "auth/invalid-email": "El correo electrónico no es válido.",
        "auth/weak-password": "La contraseña debe tener al menos 6 caracteres.",
        "auth/invalid-credential": "El correo o la contraseña son incorrectos.",
        "auth/network-request-failed": "No hay conexión. Revisá internet e intentá otra vez.",
        "auth/too-many-requests": "Hubo muchos intentos. Probá nuevamente más tarde."
    };
    return errores[error.code] || "Ocurrió un error. Revisá los datos e intentá nuevamente.";
}

formularioRegistro.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const email = document.getElementById("registro-email").value.trim();
    const password = document.getElementById("registro-password").value;
    try {
        await createUserWithEmailAndPassword(auth, email, password);
        formularioRegistro.reset();
        mostrarMensaje(mensajeCuenta, "¡Cuenta creada correctamente!");
    } catch (error) {
        mostrarMensaje(mensajeCuenta, mensajeError(error), true);
    }
});

formularioLogin.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const email = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value;
    try {
        await signInWithEmailAndPassword(auth, email, password);
        formularioLogin.reset();
        mostrarMensaje(mensajeCuenta, "¡Iniciaste sesión correctamente!");
    } catch (error) {
        mostrarMensaje(mensajeCuenta, mensajeError(error), true);
    }
});

botonCerrarSesion.addEventListener("click", async () => {
    try {
        await signOut(auth);
        mostrarMensaje(mensajeCuenta, "Cerraste sesión correctamente.");
    } catch (error) {
        mostrarMensaje(mensajeCuenta, mensajeError(error), true);
    }
});

onAuthStateChanged(auth, (usuario) => {
    const conectado = Boolean(usuario);
    formulariosCuenta.hidden = conectado;
    usuarioConectado.hidden = !conectado;
    emailUsuario.textContent = usuario ? usuario.email : "";
    if (!conectado) {
        // Los formularios vuelven a mostrarse cuando el usuario cierra sesión.
    }
});

botonFinalizar.addEventListener("click", async () => {
    mensajeCompra.textContent = "";
    mensajeCompra.classList.remove("error", "exito");

    const usuario = auth.currentUser;
    if (!usuario) {
        mostrarMensaje(mensajeCompra, "Para finalizar la compra, primero iniciá sesión.", true);
        document.getElementById("cuenta").scrollIntoView({ behavior: "smooth" });
        return;
    }

    let carrito;
    try {
        carrito = JSON.parse(localStorage.getItem("gamezone_carrito") || "{}");
    } catch (error) {
        mostrarMensaje(mensajeCompra, "No se pudo leer el carrito. Actualizá la página e intentá otra vez.", true);
        return;
    }

    const items = Object.entries(carrito || {})
        .filter(([, item]) => item && Number.isFinite(item.precio) && Number.isFinite(item.cantidad) && item.cantidad > 0)
        .map(([id, item]) => ({
            productoId: id,
            nombre: String(item.nombre || id),
            precio: item.precio,
            cantidad: Math.floor(item.cantidad),
            subtotal: item.precio * Math.floor(item.cantidad)
        }));

    if (items.length === 0) {
        mostrarMensaje(mensajeCompra, "Tu carrito está vacío. Agregá algún producto antes de finalizar.", true);
        return;
    }

    const total = items.reduce((suma, item) => suma + item.subtotal, 0);
    botonFinalizar.disabled = true;
    botonFinalizar.textContent = "Procesando...";

    try {
        const nuevoPedido = push(ref(db, `pedidos/${usuario.uid}`));
        await set(nuevoPedido, {
            usuario: usuario.email,
            productos: items,
            total,
            fecha: new Date().toISOString(),
            estado: "Confirmado"
        });

        if (typeof window.vaciarCarrito === "function") {
            window.vaciarCarrito();
        } else {
            localStorage.removeItem("gamezone_carrito");
        }

        mensajeCompra.textContent = "¡Compra realizada con éxito! Tu pedido fue confirmado. ¡Gracias por comprar en GameZone!";
        mensajeCompra.classList.add("exito");
    } catch (error) {
        console.error("No se pudo guardar el pedido:", error);
        mostrarMensaje(mensajeCompra, "No se pudo guardar el pedido en Firebase. Revisá las reglas de Realtime Database y volvé a intentar.", true);
    } finally {
        botonFinalizar.disabled = false;
        botonFinalizar.textContent = "Finalizar compra";
    }
});
