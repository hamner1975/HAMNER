const { createApp } = Vue;

createApp({
  data() {
    return {
      perfil: {
        nombre: "HAMNER",
        marca: "HAMNER",
        rol: "Informático · Desarrollador Full Stack",
        cargo: "Gerente",
        empresa: "REDESSIL.COM",
        empresaDescripcion: "Empresa dedicada a la automatización y servicios en la nube para restaurantes y mesa de ayuda para mineras.",
        empresaUrl: "https://redessil.com",
        biografiaCorta: "Gerente de REDESSIL.COM e informático con más de 20 años de experiencia creando páginas web minimalistas, sistemas a medida y soluciones con IA para negocios que quieren crecer sin complicaciones.",
        biografia: "Soy informático de formación y desarrollador Full Stack con más de 20 años de experiencia en el mundo de la tecnología. En backend trabajo con PHP puro y Python puro.",
        formacion: "Informática",
        enfoque: "La tecnología debe simplificar el negocio, no complicarlo.",
        trayectoria: [],
        aniosExperiencia: 20,
        proyectosEntregados: 0,
        foto: "",
        ubicacion: "Perú · Zona horaria GMT-5",
        disponibilidad: "Disponible para nuevos proyectos",
        redes: {}
      },
      contacto: {
        email: "hamner@redessil.com",
        whatsapp: "51995069469",
        telefono: "+51 995 069 469",
        formspreeEndpoint: "https://formspree.io/f/mzerqpqj",
        mensaje: "Cuéntame qué necesitas y te responderé con una propuesta clara."
      },
      formulario: {
        nombre: "",
        email: "",
        servicio: "",
        mensaje: "",
        privacidad: false,
        _gotcha: ""
      },
      errores: {},
      enviando: false,
      servicios: [],
      proyectos: [],
      tecnologias: [],
      proceso: [],
      faq: [],
      cargando: true,
      errorCarga: false,
      scrolled: false
    };
  },

  computed: {
    iniciales() {
      const nombre = (this.perfil.nombre || "").trim();

      if (!nombre) {
        return "?";
      }

      return nombre
        .split(/\s+/)
        .slice(0, 2)
        .map((parte) => parte.charAt(0))
        .join("")
        .toUpperCase();
    },

    anioActual() {
      return new Date().getFullYear();
    },

    whatsappUrl() {
      return this.contacto.whatsapp
        ? `https://wa.me/${this.contacto.whatsapp}`
        : "#contacto";
    },

    whatsappMensajeUrl() {
      if (!this.contacto.whatsapp) {
        return "#contacto";
      }

      const texto = encodeURIComponent(
        "Hola HAMNER, vi tu portafolio y quiero conversar sobre un proyecto."
      );

      return `${this.whatsappUrl}?text=${texto}`;
    }
  },

  mounted() {
    this.cargarDatos();
    window.addEventListener("scroll", this.actualizarScroll, { passive: true });
  },

  beforeUnmount() {
    window.removeEventListener("scroll", this.actualizarScroll);
  },

  methods: {
    async cargarDatos() {
      try {
        let datos = null;
        const esPreview =
          new URLSearchParams(window.location.search).get("preview") === "1";

        if (esPreview) {
          const borrador = localStorage.getItem("hamner_admin_draft");

          if (borrador) {
            try {
              datos = JSON.parse(borrador);
            } catch (error) {
              console.warn("El borrador local no es válido. Se usará data.json.", error);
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
        }

        if (datos.perfil) {
          this.perfil = { ...this.perfil, ...datos.perfil };
        }

        if (datos.contacto) {
          this.contacto = { ...this.contacto, ...datos.contacto };
        }

        if (Array.isArray(datos.servicios)) {
          this.servicios = datos.servicios;
        }

        if (Array.isArray(datos.proyectos)) {
          this.proyectos = datos.proyectos;
        }

        if (Array.isArray(datos.tecnologias)) {
          this.tecnologias = datos.tecnologias;
        }

        if (Array.isArray(datos.proceso)) {
          this.proceso = datos.proceso;
        }

        if (Array.isArray(datos.faq)) {
          this.faq = datos.faq;
        }
      } catch (error) {
        this.errorCarga = true;
        console.warn(
          "No se pudo cargar data.json. Se están usando los datos de respaldo. " +
            "Si estás probando en local, usa Live Server o un servidor HTTP.",
          error
        );
      } finally {
        this.cargando = false;
      }
    },

    validarCampo(campo) {
      const valor = this.formulario[campo];
      let error = "";

      if (campo === "nombre" && !valor.trim()) {
        error = "Escribe tu nombre.";
      }

      if (campo === "email") {
        if (!valor.trim()) {
          error = "Escribe tu correo.";
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor)) {
          error = "Ingresa un correo válido.";
        }
      }

      if (campo === "servicio" && !valor) {
        error = "Selecciona un servicio.";
      }

      if (campo === "mensaje" && valor.trim().length < 10) {
        error = "Cuéntame un poco más (mínimo 10 caracteres).";
      }

      if (campo === "privacidad" && !valor) {
        error = "Debes aceptar el uso de tus datos.";
      }

      if (error) {
        this.errores[campo] = error;
      } else {
        delete this.errores[campo];
      }

      return !error;
    },

    validarFormulario() {
      ["nombre", "email", "servicio", "mensaje", "privacidad"].forEach((campo) => {
        this.validarCampo(campo);
      });

      return Object.keys(this.errores).length === 0;
    },

    async enviarFormulario() {
      if (!this.validarFormulario()) {
        if (window.Swal) {
          Swal.fire({
            icon: "warning",
            title: "Revisa los campos",
            text: "Hay datos pendientes o incorrectos antes de enviar.",
            confirmButtonColor: "#2563EB"
          });
        }
        return;
      }

      if (!this.contacto.formspreeEndpoint) {
        this.enviarPorCorreo();
        return;
      }

      this.enviando = true;

      try {
        const respuesta = await fetch(this.contacto.formspreeEndpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json"
          },
          body: JSON.stringify({
            nombre: this.formulario.nombre,
            email: this.formulario.email,
            servicio: this.formulario.servicio,
            mensaje: this.formulario.mensaje,
            _subject: `Contacto desde el portafolio: ${this.formulario.servicio}`,
            origen: "Portafolio HAMNER",
            _gotcha: this.formulario._gotcha
          })
        });

        if (!respuesta.ok) {
          throw new Error(`Formspree respondió con HTTP ${respuesta.status}`);
        }

        if (window.HAMNER_TRACKING) {
          window.HAMNER_TRACKING.lead("formulario");
        }

        if (window.Swal) {
          await Swal.fire({
            icon: "success",
            title: "Mensaje enviado",
            text: "Gracias por escribirme. Te responderé lo antes posible.",
            confirmButtonText: "Cerrar",
            confirmButtonColor: "#2563EB"
          });
        }

        this.formulario = {
          nombre: "",
          email: "",
          servicio: "",
          mensaje: "",
          privacidad: false,
          _gotcha: ""
        };
        this.errores = {};
      } catch (error) {
        console.error("Error al enviar el formulario:", error);

        if (window.Swal) {
          Swal.fire({
            icon: "error",
            title: "No se pudo enviar",
            text: "Intenta nuevamente o escríbeme directamente por WhatsApp.",
            confirmButtonText: "Usar WhatsApp",
            confirmButtonColor: "#128C7E",
            showCancelButton: true,
            cancelButtonText: "Cerrar",
            cancelButtonColor: "#64748B"
          }).then((resultado) => {
            if (resultado.isConfirmed) {
              window.open(this.whatsappMensajeUrl, "_blank", "noopener,noreferrer");
            }
          });
        }
      } finally {
        this.enviando = false;
      }
    },

    enviarPorCorreo() {
      const asunto = encodeURIComponent(
        `Contacto desde el portafolio: ${this.formulario.servicio}`
      );

      const cuerpo = encodeURIComponent(
        `Hola HAMNER,\n\n${this.formulario.mensaje}\n\n` +
          `Nombre: ${this.formulario.nombre}\n` +
          `Correo: ${this.formulario.email}\n` +
          `Servicio: ${this.formulario.servicio}`
      );

      const mailto = `mailto:${this.contacto.email}?subject=${asunto}&body=${cuerpo}`;

      if (!window.Swal) {
        window.location.href = mailto;
        return;
      }

      Swal.fire({
        icon: "success",
        title: "Mensaje preparado",
        text: "Se abrirá tu cliente de correo con los datos. Si no se abre, puedes usar WhatsApp.",
        confirmButtonText: "Abrir correo",
        confirmButtonColor: "#2563EB",
        showDenyButton: true,
        denyButtonText: "Usar WhatsApp",
        denyButtonColor: "#128C7E",
        showCancelButton: true,
        cancelButtonText: "Cancelar",
        cancelButtonColor: "#64748B"
      }).then((resultado) => {
        if (resultado.isConfirmed) {
          if (window.HAMNER_TRACKING) {
            window.HAMNER_TRACKING.lead("correo");
          }
          window.location.href = mailto;
        }

        if (resultado.isDenied) {
          window.open(this.whatsappMensajeUrl, "_blank", "noopener,noreferrer");
        }
      });
    },

    actualizarScroll() {
      this.scrolled = window.scrollY > 8;
    }
  }
}).mount("#app");
