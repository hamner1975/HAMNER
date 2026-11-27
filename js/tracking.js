const HAMNER_TRACKING = {
  googleTagId: "",
  googleAdsConversionLabel: "",
  metaPixelId: "",

  cargar() {
    if (this.googleTagId) {
      const script = document.createElement("script");
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(this.googleTagId)}`;
      document.head.appendChild(script);

      window.dataLayer = window.dataLayer || [];
      window.gtag = function () {
        window.dataLayer.push(arguments);
      };
      window.gtag("js", new Date());
      window.gtag("config", this.googleTagId);
    }

    if (this.metaPixelId) {
      !(function (f, b, e, v, n, t, s) {
        if (f.fbq) return;
        n = f.fbq = function () {
          n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
        };
        if (!f._fbq) f._fbq = n;
        n.push = n;
        n.loaded = true;
        n.version = "2.0";
        n.queue = [];
        t = b.createElement(e);
        t.async = true;
        t.src = v;
        s = b.getElementsByTagName(e)[0];
        s.parentNode.insertBefore(t, s);
      })(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");

      window.fbq("init", this.metaPixelId);
      window.fbq("track", "PageView");
    }
  },

  lead(origen) {
    if (window.gtag) {
      window.gtag("event", "generate_lead", { method: origen });

      if (this.googleAdsConversionLabel) {
        window.gtag("event", "conversion", {
          send_to: `${this.googleTagId}/${this.googleAdsConversionLabel}`
        });
      }
    }

    if (window.fbq) {
      window.fbq("track", "Lead", { content_name: origen });
    }
  }
};

document.addEventListener("click", (event) => {
  const objetivo = event.target instanceof Element ? event.target : null;

  if (!objetivo) {
    return;
  }

  const enlaceWhatsApp = objetivo.closest('a[href*="wa.me"]');
  const enlaceCorreo = objetivo.closest('a[href^="mailto:"]');

  if (enlaceWhatsApp) {
    HAMNER_TRACKING.lead("whatsapp");
  }

  if (enlaceCorreo) {
    HAMNER_TRACKING.lead("email");
  }
});

HAMNER_TRACKING.cargar();
window.HAMNER_TRACKING = HAMNER_TRACKING;
