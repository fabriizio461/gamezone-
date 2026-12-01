
const URL_PRODUCTOS =
    "https://game-store-84064-default-rtdb.firebaseio.com/productos.json";
const productos = {};
const anclasProductos = {
    teclado: "teclados",
    mouse: "mouse",
    auriculares: "auriculares",
    monitor: "monitores"
};

let carrito = {};

function formatoPrecio(numero) {
    return "$" + numero.toLocaleString("es-AR");
}

async function cargarProductos() {
    const respuesta = await fetch(URL_PRODUCTOS);

    if (!respuesta.ok) {
        throw new Error("Firebase respondió con HTTP " + respuesta.status + ".");
    }

    const datos = await respuesta.json();

    if (datos === null) {
        renderizarProductos();
        return;
    }

    if (typeof datos !== "object" || Array.isArray(datos)) {
        throw new Error("La ruta /productos debe contener productos organizados por ID.");
    }

    for (const [id, producto] of Object.entries(datos)) {
        if (
            !producto ||
            typeof producto.nombre !== "string" ||
            !producto.nombre.trim() ||
            typeof producto.precio !== "number" ||
            !Number.isFinite(producto.precio) ||
            producto.precio < 0
        ) {
            throw new Error("El producto '" + id + "' necesita nombre y precio numérico.");
        }

        productos[id] = {
            nombre: producto.nombre,
            precio: producto.precio,
            descripcion:
                typeof producto.descripcion === "string"
                    ? producto.descripcion
                    : "",
            imagen:
                typeof producto.imagen === "string"
                    ? producto.imagen
                    : "",
            icono: typeof producto.icono === "string" ? producto.icono : ""
        };
    }

    renderizarProductos();
}

function renderizarProductos() {
    const lista = document.getElementById("lista-productos");
    const estado = document.getElementById("estado-productos");

    lista.replaceChildren();

    for (const [id, producto] of Object.entries(productos)) {
        const tarjeta = document.createElement("article");
        tarjeta.className = "producto";

        if (anclasProductos[id]) {
            tarjeta.id = anclasProductos[id];
        }

        if (producto.imagen) {
            const imagen = document.createElement("img");
            imagen.src = producto.imagen;
            imagen.alt = producto.nombre;
            tarjeta.appendChild(imagen);
        }

        const nombre = document.createElement("h3");
        nombre.textContent = [producto.icono, producto.nombre]
            .filter(Boolean)
            .join(" ");

        const descripcion = document.createElement("p");
        descripcion.textContent = producto.descripcion;

        const precio = document.createElement("strong");
        precio.className = "precio";
        precio.textContent = formatoPrecio(producto.precio);

        const cantidad = document.createElement("div");
        cantidad.className = "cantidad";

        const restar = document.createElement("button");
        restar.type = "button";
        restar.textContent = "−";
        restar.addEventListener("click", () => cambiarCantidad(id, -1));

        const contador = document.createElement("span");
        contador.id = "cantidad-" + id;
        contador.textContent = "1";

        const sumar = document.createElement("button");
        sumar.type = "button";
        sumar.textContent = "+";
        sumar.addEventListener("click", () => cambiarCantidad(id, 1));

        cantidad.append(restar, contador, sumar);

        const botonAgregar = document.createElement("button");
        botonAgregar.type = "button";
        botonAgregar.className = "agregar";
        botonAgregar.textContent = "Agregar al carrito";
        botonAgregar.addEventListener("click", () => agregar(id));

        tarjeta.append(nombre, descripcion, precio, cantidad, botonAgregar);
        lista.appendChild(tarjeta);
    }

    estado.hidden = Object.keys(productos).length > 0;
    if (Object.keys(productos).length === 0) {
        estado.textContent = "No hay productos en Firebase todavía.";
    }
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

async function iniciarTienda() {
    const estado = document.getElementById("estado-productos");
    document.getElementById("lista-productos").replaceChildren();

    try {
        await cargarProductos();
    } catch (error) {
        console.error("No se pudieron cargar los productos desde Firebase.", error);
        estado.textContent =
            "No se pudieron cargar los productos. " + error.message;
    }

    cargarCarrito();
}

iniciarTienda();
