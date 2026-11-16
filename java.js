
const productos = {
    teclado: { nombre: "Teclado Mecánico RGB", precio: 85000 },
    mouse: { nombre: "Mouse Gamer RGB", precio: 45000 },
    auriculares: { nombre: "Auriculares Gamer", precio: 70000 },
    monitor: { nombre: "Monitor Gamer 144Hz", precio: 250000 },
    joystick: { nombre: "Joystick Inalámbrico", precio: 65000 },
    gabinete: { nombre: "Gabinete Gamer RGB", precio: 180000 },
    mousepad: { nombre: "Mousepad XXL RGB", precio: 35000 },
    microfono: { nombre: "Micrófono Gamer", precio: 90000 },
    webcam: { nombre: "Webcam Full HD", precio: 55000 },
    silla: { nombre: "Silla Gamer", precio: 220000 }
};

let carrito = {};

function formatoPrecio(numero) {
    return "$" + numero.toLocaleString("es-AR");
}

function cambiarCantidad(id, cambio) {
    const elemento = document.getElementById("cantidad-" + id);

    if (!elemento || !productos[id]) return;

    const actual = parseInt(elemento.textContent, 10) || 1;
    elemento.textContent = Math.max(1, actual + cambio);
}

function agregar(id) {
    if (!productos[id]) return;

    const elemento = document.getElementById("cantidad-" + id);
    const cantidad = Math.max(
        1,
        parseInt(elemento.textContent, 10) || 1
    );

    if (!carrito[id]) {
        carrito[id] = {
            nombre: productos[id].nombre,
            precio: productos[id].precio,
            cantidad: 0
        };
    }

    carrito[id].cantidad += cantidad;

    guardarCarrito();
    actualizarCarrito();

    alert("¡Producto agregado al carrito!");
}

function quitar(id) {
    delete carrito[id];
    guardarCarrito();
    actualizarCarrito();
}

function vaciarCarrito() {
    carrito = {};
    guardarCarrito();
    actualizarCarrito();
}

function guardarCarrito() {
    try {
        localStorage.setItem("gamezone_carrito", JSON.stringify(carrito));
    } catch (error) {
        console.warn("No se pudo guardar el carrito.", error);
    }
}

function actualizarCarrito() {
    const lista = document.getElementById("lista-carrito");
    const totalElemento = document.getElementById("total");
    const contador = document.getElementById("contador");

    lista.replaceChildren();

    let total = 0;
    let unidades = 0;

    for (const id in carrito) {
        const item = carrito[id];

        if (
            !item ||
            !Number.isFinite(item.precio) ||
            !Number.isFinite(item.cantidad) ||
            item.cantidad <= 0
        ) {
            continue;
        }

        const subtotal = item.precio * item.cantidad;
        total += subtotal;
        unidades += item.cantidad;

        const fila = document.createElement("div");
        fila.className = "item-carrito";

        const informacion = document.createElement("div");

        const nombre = document.createElement("strong");
        nombre.textContent = item.nombre;

        const detalle = document.createElement("small");
        detalle.textContent =
            item.cantidad + " x " + formatoPrecio(item.precio);

        informacion.append(nombre, detalle);

        const ladoDerecho = document.createElement("div");

        const importe = document.createElement("strong");
        importe.textContent = formatoPrecio(subtotal);

        const boton = document.createElement("button");
        boton.className = "quitar";
        boton.textContent = "Eliminar";
        boton.addEventListener("click", () => quitar(id));

        ladoDerecho.append(importe, document.createTextNode(" "), boton);
        fila.append(informacion, ladoDerecho);
        lista.appendChild(fila);
    }

    if (unidades === 0) {
        const mensaje = document.createElement("p");
        mensaje.className = "subtitulo";
        mensaje.textContent = "Todavía no agregaste productos.";
        lista.appendChild(mensaje);
    }

    totalElemento.textContent = formatoPrecio(total);
    contador.textContent = unidades;
}

function cargarCarrito() {
    try {
        const guardado = localStorage.getItem("gamezone_carrito");
        const datos = guardado ? JSON.parse(guardado) : {};

        if (
            datos &&
            typeof datos === "object" &&
            !Array.isArray(datos)
        ) {
            for (const id in productos) {
                const item = datos[id];

                if (
                    item &&
                    Number.isFinite(item.cantidad) &&
                    item.cantidad > 0 &&
                    Number.isFinite(item.precio) &&
                    item.precio === productos[id].precio
                ) {
                    carrito[id] = {
                        nombre: productos[id].nombre,
                        precio: productos[id].precio,
                        cantidad: Math.floor(item.cantidad)
                    };
                }
            }
        }
    } catch (error) {
        carrito = {};
    }

    actualizarCarrito();
}

cargarCarrito();
