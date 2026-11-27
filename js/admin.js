const { createApp } = Vue;

const DRAFT_KEY = "hamner_admin_draft";
const PASSWORD_HASH_KEY = "hamner_admin_password_hash";
const SESSION_KEY = "hamner_admin_session";
const SESSION_DURATION = 30 * 60 * 1000;
const DEFAULT_PASSWORD_HASH = "358fbec6a8a8c73e62cb10e65770b7ba5feaddd9f9a03b609438893d75562d3b";

async function hashPassword(texto) {
  if (!window.crypto || !window.crypto.subtle) {
    throw new Error("Web Crypto no está disponible. Usa HTTPS o Live Server.");
  }

  const datos = new TextEncoder().encode(texto);
  const digest = await window.crypto.subtle.digest("SHA-256", datos);

  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function nuevoId(prefijo) {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return `${prefijo}-${window.crypto.randomUUID()}`;
  }

  return `${prefijo}-${Date.now()}`;
}

function normalizarDatos(datos = {}) {
  const perfil = datos.perfil || {};

  return {
    ...datos,
    perfil: {
      nombre: "",
      marca: "HAMNER",
      rol: "",
      cargo: "",
      empresa: "",
      empresaDescripcion: "",
      empresaUrl: "",
      biografiaCorta: "",
      biografia: "",
      formacion: "",
      enfoque: "",
      trayectoria: [],
      aniosExperiencia: 0,
      proyectosEntregados: 0,
      foto: "",
      ubicacion: "",
      disponibilidad: "",
      ...perfil,
      redes: {
        github: "",
        linkedin: "",
        whatsapp: "",
        ...(perfil.redes || {})
      }
    },
    servicios: (Array.isArray(datos.servicios) ? datos.servicios : []).map((servicio) => ({
      ...servicio,
      items: Array.isArray(servicio.items) ? servicio.items : []
    })),
    proyectos: (Array.isArray(datos.proyectos) ? datos.proyectos : []).map((proyecto) => ({
      ...proyecto,
      stack: Array.isArray(proyecto.stack) ? proyecto.stack : []
    })),
    tecnologias: Array.isArray(datos.tecnologias) ? datos.tecnologias : [],
    proceso: Array.isArray(datos.proceso) ? datos.proceso : [],
    faq: Array.isArray(datos.faq) ? datos.faq : [],
    testimonios: Array.isArray(datos.testimonios) ? datos.testimonios : [],
    contacto: {
      email: "",
      whatsapp: "",
      telefono: "",
      formspreeEndpoint: "",
      mensaje: "",
      ...(datos.contacto || {})
    }
  };
}

createApp({
  data() {
    return {
      autenticado: false,
      password: "",
      errorLogin: "",
      loginCargando: false,
      mostrarPassword: false,
      tabActiva: "perfil",
      tabs: [
        { id: "perfil", titulo: "Perfil", icono: "bi-person" },
        { id: "servicios", titulo: "Servicios", icono: "bi-grid" },
        { id: "proyectos", titulo: "Proyectos", icono: "bi-collection" },
        { id: "ajustes", titulo: "Ajustes", icono: "bi-gear" }
      ],
      datos: normalizarDatos({}),
      cargando: true,
      origenDatos: "data.json",
      ultimoGuardado: "",
      mostrarErrores: false,
      nuevaPassword: "",
      confirmarPassword: "",
      guardarTimer: null
    };
  },

  computed: {
    tabTitulo() {
      const tab = this.tabs.find((item) => item.id === this.tabActiva);
      return tab ? tab.titulo : "";
    },

    marcaTemporal() {
      return this.datos.perfil.marca || "HAMNER";
    }
  },

  watch: {
    datos: {
      deep: true,
      handler() {
        if (!this.cargando) {
          this.programarGuardado();
        }
      }
    }
  },

  async mounted() {
    await this.verificarSesion();
  },

  beforeUnmount() {
    clearTimeout(this.guardarTimer);
  },

  methods: {
    async verificarSesion() {
      try {
        const sesionGuardada = sessionStorage.getItem(SESSION_KEY);

        if (!sesionGuardada) {
          return;
        }

        const sesion = JSON.parse(sesionGuardada);

        if (sesion && sesion.expires > Date.now()) {
          this.autenticado = true;
          await this.cargarDatos();
        } else {
          sessionStorage.removeItem(SESSION_KEY);
        }
      } catch (error) {
        sessionStorage.removeItem(SESSION_KEY);
      }
    },

    async iniciarSesion() {
      this.errorLogin = "";

      if (!this.password.trim()) {
        this.errorLogin = "Escribe tu frase de acceso.";
        return;
      }

      this.loginCargando = true;

      try {
        const hashIngresado = await hashPassword(this.password);
        const hashGuardado = localStorage.getItem(PASSWORD_HASH_KEY) || DEFAULT_PASSWORD_HASH;

        if (hashIngresado !== hashGuardado) {
          this.errorLogin = "La frase de acceso no es correcta.";
          return;
        }

        sessionStorage.setItem(
          SESSION_KEY,
          JSON.stringify({ expires: Date.now() + SESSION_DURATION })
        );

        this.autenticado = true;
        this.password = "";
        await this.cargarDatos();
      } catch (error) {
        this.errorLogin = error.message || "No se pudo verificar la frase.";
      } finally {
        this.loginCargando = false;
      }
    },

    cerrarSesion() {
      sessionStorage.removeItem(SESSION_KEY);
      this.autenticado = false;
      this.password = "";
      this.mostrarErrores = false;
      this.ultimoGuardado = "";
      this.datos = normalizarDatos({});
    },

    async cargarDatos(forzarJson = false) {
      this.cargando = true;
      let cargado = false;

      try {
        let datos = null;

        if (!forzarJson) {
          const borrador = localStorage.getItem(DRAFT_KEY);

          if (borrador) {
            try {
              datos = JSON.parse(borrador);
              this.origenDatos = "borrador";
            } catch (error) {
              localStorage.removeItem(DRAFT_KEY);
            }
          }
        }

        if (!datos) {
          const respuesta = await fetch(`./data.json?v=${Date.now()}`, {
            cache: "no-store"
          });

          if (!respuesta.ok) {
            throw new Error(`No se pudo cargar data.json (HTTP ${respuesta.status})`);
          }

          datos = await respuesta.json();
          this.origenDatos = "data.json";
        }

        this.datos = normalizarDatos(datos);
        this.ultimoGuardado = "";
        this.mostrarErrores = false;
        cargado = true;
      } catch (error) {
        console.error("Error al cargar los datos del panel:", error);

        if (window.Swal) {
          Swal.fire({
            icon: "error",
            title: "No se pudieron cargar los datos",
            text: "Revisa que data.json exista y que estés usando Live Server o un servidor HTTP.",
            confirmButtonColor: "#2563EB"
          });
        }
      } finally {
        this.cargando = false;
      }

      if (cargado) {
        this.guardarBorradorAhora();
      }

      return cargado;
    },

    programarGuardado() {
      clearTimeout(this.guardarTimer);
      this.guardarTimer = setTimeout(() => {
        this.guardarBorradorAhora();
      }, 500);
    },

    guardarBorradorAhora() {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(this.datos));
        this.ultimoGuardado = new Date().toLocaleTimeString("es-PE", {
          hour: "2-digit",
          minute: "2-digit"
        });
      } catch (error) {
        console.warn("No se pudo guardar el borrador local:", error);
      }
    },

    estadoCampo(valor) {
      if (!this.mostrarErrores) {
        return {};
      }

      const valido = valor !== null && valor !== undefined && String(valor).trim().length > 0;
      return valido ? { "is-valid": true } : { "is-invalid": true };
    },

    validarDatos() {
      this.mostrarErrores = true;

      const errores = [];
      const perfil = this.datos.perfil;
      const contacto = this.datos.contacto;

      if (!perfil.nombre || !perfil.nombre.trim()) errores.push("Nombre del perfil");
      if (!perfil.marca || !perfil.marca.trim()) errores.push("Marca");
      if (!perfil.rol || !perfil.rol.trim()) errores.push("Rol");
      if (!perfil.biografiaCorta || !perfil.biografiaCorta.trim()) errores.push("Biografía corta");
      if (!perfil.biografia || !perfil.biografia.trim()) errores.push("Biografía completa");
      if (!contacto.email || !contacto.email.trim()) {
        errores.push("Correo de contacto");
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contacto.email)) {
        errores.push("Correo de contacto válido");
      }
      if (!contacto.whatsapp || !contacto.whatsapp.trim()) errores.push("WhatsApp");

      this.datos.servicios.forEach((servicio, index) => {
        if (!servicio.titulo || !servicio.titulo.trim()) {
          errores.push(`Servicio ${index + 1}: título`);
        }
        if (!servicio.descripcion || !servicio.descripcion.trim()) {
          errores.push(`Servicio ${index + 1}: descripción`);
        }
      });

      this.datos.proyectos.forEach((proyecto, index) => {
        if (!proyecto.titulo || !proyecto.titulo.trim()) {
          errores.push(`Proyecto ${index + 1}: título`);
        }
        if (!proyecto.descripcion || !proyecto.descripcion.trim()) {
          errores.push(`Proyecto ${index + 1}: descripción`);
        }
      });

      if (errores.length) {
        if (window.Swal) {
          const lista = errores.slice(0, 8).map((error) => `<li>${error}</li>`).join("");
          const extra = errores.length > 8
            ? `<p class="mb-0 mt-2">Y ${errores.length - 8} más...</p>`
            : "";

          Swal.fire({
            icon: "warning",
            title: "Revisa los datos",
            html: `<ul class="text-start mb-0">${lista}</ul>${extra}`,
            confirmButtonColor: "#2563EB"
          });
        }

        return false;
      }

      return true;
    },

    async exportarData() {
      if (!this.validarDatos()) {
        return;
      }

      this.guardarBorradorAhora();

      const json = JSON.stringify(this.datos, null, 2);
      const blob = new Blob([json], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const enlace = document.createElement("a");

      enlace.href = url;
      enlace.download = "data.json";
      document.body.appendChild(enlace);
      enlace.click();
      enlace.remove();
      URL.revokeObjectURL(url);

      if (window.Swal) {
        await Swal.fire({
          icon: "success",
          title: "data.json exportado",
          html: "Reemplaza el archivo <code>data.json</code> de tu repositorio, haz commit y push. GitHub Pages se actualizará en 1–2 minutos.",
          confirmButtonColor: "#2563EB"
        });
      }
    },

    async restaurarDesdeJson() {
      if (window.Swal) {
        const confirmacion = await Swal.fire({
          icon: "warning",
          title: "¿Restaurar data.json?",
          text: "Se descartarán los cambios guardados en el borrador local.",
          showCancelButton: true,
          confirmButtonText: "Sí, restaurar",
          confirmButtonColor: "#EF4444",
          cancelButtonText: "Cancelar"
        });

        if (!confirmacion.isConfirmed) {
          return;
        }
      }

      const restaurado = await this.cargarDatos(true);

      if (restaurado && window.Swal) {
        Swal.fire({
          icon: "success",
          title: "Datos restaurados",
          text: "Se cargó la versión publicada de data.json.",
          confirmButtonColor: "#2563EB"
        });
      }
    },

    abrirPreview() {
      window.open("index.html?preview=1", "_blank", "noopener");
    },

    agregarServicio() {
      this.datos.servicios.push({
        id: nuevoId("servicio"),
        icono: "bi-stars",
        titulo: "",
        descripcion: "",
        items: []
      });
    },

    async eliminarServicio(index) {
      const servicio = this.datos.servicios[index];
      const nombre = servicio.titulo || "este servicio";

      if (window.Swal) {
        const confirmacion = await Swal.fire({
          icon: "warning",
          title: `¿Eliminar ${nombre}?`,
          text: "Esta acción no se puede deshacer.",
          showCancelButton: true,
          confirmButtonText: "Eliminar",
          confirmButtonColor: "#EF4444",
          cancelButtonText: "Cancelar"
        });

        if (!confirmacion.isConfirmed) {
          return;
        }
      }

      this.datos.servicios.splice(index, 1);
    },

    actualizarItems(servicio, texto) {
      servicio.items = texto
        .split("\n")
        .map((item) => item.trim())
        .filter(Boolean);
    },

    agregarProyecto() {
      this.datos.proyectos.push({
        id: nuevoId("proyecto"),
        titulo: "",
        categoria: "",
        descripcion: "",
        resultado: "",
        imagen: "",
        stack: [],
        enlace: "",
        etiqueta: ""
      });
    },

    async eliminarProyecto(index) {
      const proyecto = this.datos.proyectos[index];
      const nombre = proyecto.titulo || "este proyecto";

      if (window.Swal) {
        const confirmacion = await Swal.fire({
          icon: "warning",
          title: `¿Eliminar ${nombre}?`,
          text: "Esta acción no se puede deshacer.",
          showCancelButton: true,
          confirmButtonText: "Eliminar",
          confirmButtonColor: "#EF4444",
          cancelButtonText: "Cancelar"
        });

        if (!confirmacion.isConfirmed) {
          return;
        }
      }

      this.datos.proyectos.splice(index, 1);
    },

    actualizarStack(proyecto, texto) {
      proyecto.stack = texto
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
    },

    async cambiarPassword() {
      const nueva = this.nuevaPassword.trim();

      if (nueva.length < 8) {
        if (window.Swal) {
          Swal.fire({
            icon: "warning",
            title: "Frase demasiado corta",
            text: "Usa al menos 8 caracteres.",
            confirmButtonColor: "#2563EB"
          });
        }
        return;
      }

      if (nueva !== this.confirmarPassword) {
        if (window.Swal) {
          Swal.fire({
            icon: "warning",
            title: "Las frases no coinciden",
            text: "Revisa la confirmación de la nueva frase.",
            confirmButtonColor: "#2563EB"
          });
        }
        return;
      }

      try {
        const hash = await hashPassword(nueva);
        localStorage.setItem(PASSWORD_HASH_KEY, hash);
        this.nuevaPassword = "";
        this.confirmarPassword = "";

        if (window.Swal) {
          Swal.fire({
            icon: "success",
            title: "Frase actualizada",
            text: "La nueva frase se guardó en este navegador.",
            confirmButtonColor: "#2563EB"
          });
        }
      } catch (error) {
        if (window.Swal) {
          Swal.fire({
            icon: "error",
            title: "No se pudo actualizar",
            text: error.message || "Intenta nuevamente.",
            confirmButtonColor: "#2563EB"
          });
        }
      }
    }
  }
}).mount("#adminApp");
