const WHATSAPP_NUMBER = "5567993473116";

const pushEvent = (name, detail = {}) => {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event: name, ...detail });
  window.dispatchEvent(new CustomEvent("chora8:event", { detail: { name, ...detail } }));
};

pushEvent("page_view");

document.querySelectorAll("[data-event]").forEach((element) => {
  element.addEventListener("click", () => {
    pushEvent(element.dataset.event);
  });
});

const video = document.querySelector(".video-frame video");
const videoToggle = document.querySelector("[data-video-toggle]");

if (video && videoToggle) {
  videoToggle.addEventListener("click", () => {
    if (video.paused) {
      video.play();
      videoToggle.textContent = "Pausar";
      videoToggle.setAttribute("aria-label", "Pausar video");
    } else {
      video.pause();
      videoToggle.textContent = "Reproduzir";
      videoToggle.setAttribute("aria-label", "Reproduzir video");
    }
  });
}

const SERVED_STATES = ["MS", "MT", "GO", "PR", "SP", "SC"];

const buildWhatsappUrl = (formData) => {
  const estado = formData.get("estado");
  const inRegion = SERVED_STATES.includes(estado);
  const statusLine = inRegion
    ? "✅ Regiao atendida — quero receber orcamento!"
    : "⚠️ Minha regiao ainda nao e atendida — quero ser avisado quando abrir!";

  const lines = [
    "Ola! Vim pelo site da Chora 8.",
    statusLine,
    "",
    `Nome: ${formData.get("nome")}`,
    `WhatsApp: ${formData.get("whatsapp")}`,
    `Cidade/Estado: ${formData.get("cidade")} - ${estado}`,
    `Prazo de compra: ${formData.get("prazo")}`,
  ];

  return `https://api.whatsapp.com/send/?phone=${WHATSAPP_NUMBER}&text=${encodeURIComponent(lines.join("\n"))}`;
};

const regionAlert = document.querySelector("[data-region-alert]");

const quoteForm = document.querySelector("[data-quote-form]");

if (quoteForm) {
  quoteForm.addEventListener("focusin", () => pushEvent("start_quote_form"), { once: true });
  quoteForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(quoteForm);
    const estado = formData.get("estado");
    const inRegion = SERVED_STATES.includes(estado);

    if (!inRegion && regionAlert) {
      regionAlert.hidden = false;
    }

    pushEvent("submit_quote_form", {
      state: estado,
      in_region: inRegion,
      prazo: formData.get("prazo"),
    });

    window.location.href = buildWhatsappUrl(formData);
  });
}


const testimonialSection = document.querySelector("#depoimentos");
const faqSection = document.querySelector("#faq");

const loadInstagramEmbedScript = () => {
  if (window.instgrm) {
    try {
      window.instgrm.Embeds.process();
    } catch (e) {
      console.error(e);
    }
    return;
  }
  const script = document.createElement("script");
  script.async = true;
  script.src = "https://www.instagram.com/embed.js";
  document.body.appendChild(script);
};

const observeOnce = (target, eventName) => {
  if (!target || !("IntersectionObserver" in window)) return;
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        pushEvent(eventName);
        if (eventName === "view_testimonials") {
          loadInstagramEmbedScript();
        }
        observer.disconnect();
      }
    },
    { threshold: 0.15 }
  );
  observer.observe(target);
};

observeOnce(testimonialSection, "view_testimonials");
observeOnce(faqSection, "view_faq");

document.querySelectorAll("details").forEach((details) => {
  details.addEventListener("toggle", () => {
    if (details.open) pushEvent("open_faq_item", { question: details.querySelector("summary")?.textContent || "" });
  });
});

// Lazy load hero background video
const lazyHeroVideo = document.querySelector(".hero__video-wrap video");
if (lazyHeroVideo) {
  const source = lazyHeroVideo.querySelector("source");
  if (source && source.dataset.src) {
    source.src = source.dataset.src;
    lazyHeroVideo.load();
    lazyHeroVideo.play().catch((err) => {
      console.warn("Autoplay was prevented or video failed to play:", err);
    });
  }
}

// Lógica de Filtros do Catálogo (loja.html)
const filterButtons = document.querySelectorAll(".filter-btn");
const productCards = document.querySelectorAll(".product-card");

if (filterButtons.length > 0 && productCards.length > 0) {
  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterButtons.forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-selected", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");

      const filterValue = btn.dataset.filter;

      productCards.forEach((card) => {
        if (filterValue === "all" || card.dataset.category === filterValue) {
          card.classList.remove("hide");
        } else {
          card.classList.add("hide");
        }
      });
    });
  });
}

// Integração de cliques em produtos do catálogo com o formulário
document.querySelectorAll("[data-select-product]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const productVal = btn.dataset.selectProduct;
    const detailVal = btn.dataset.productDetail;
    const selectEl = document.getElementById("form-product-select");
    const messageEl = document.getElementById("form-message");

    if (selectEl) {
      selectEl.value = productVal;
    }
    if (messageEl && detailVal) {
      messageEl.value = `Ola! Gostaria de saber mais sobre o modelo: ${detailVal}`;
    }
  });
});

// Carousel Infinito para a seção Audience
const initAudienceCarousel = () => {
  const track = document.querySelector('.audience-carousel__track');
  if (!track) return;
  
  const originalSlides = Array.from(track.children);
  if (originalSlides.length === 0) return;

  const originalCount = originalSlides.length;

  // Clone slides to support infinite loop seamlessly
  originalSlides.forEach(slide => {
    const cloneLast = slide.cloneNode(true);
    const cloneFirst = slide.cloneNode(true);
    track.appendChild(cloneLast);
    track.insertBefore(cloneFirst, track.firstChild);
  });

  let currentIndex = originalCount;
  let isTransitioning = false;

  const updateCarousel = (instant = false) => {
    if (instant) {
      track.style.transition = 'none';
    } else {
      track.style.transition = 'transform 0.5s cubic-bezier(0.25, 1, 0.5, 1)';
    }

    const gap = 18;
    const slideWidth = track.firstElementChild.getBoundingClientRect().width;
    const offset = -currentIndex * (slideWidth + gap);
    track.style.transform = `translateX(${offset}px)`;

    // Update indicators
    const indicators = document.querySelectorAll('.carousel-indicators .indicator');
    indicators.forEach((ind, i) => {
      const activeIdx = (currentIndex - originalCount) % originalCount;
      const normalizedActiveIdx = activeIdx < 0 ? activeIdx + originalCount : activeIdx;
      ind.classList.toggle('active', i === normalizedActiveIdx);
    });
  };

  // Reset autoplay timer when user interacts
  const resetAutoPlay = () => {
    clearInterval(autoPlayInterval);
    autoPlayInterval = setInterval(handleNext, 5000);
  };

  // Create indicators
  const indicatorsContainer = document.querySelector('.carousel-indicators');
  if (indicatorsContainer) {
    indicatorsContainer.innerHTML = '';
    for (let i = 0; i < originalCount; i++) {
      const indicator = document.createElement('button');
      indicator.type = 'button';
      indicator.className = `indicator ${i === 0 ? 'active' : ''}`;
      indicator.setAttribute('aria-label', `Ir para slide ${i + 1}`);
      indicator.addEventListener('click', () => {
        if (isTransitioning) return;
        currentIndex = originalCount + i;
        updateCarousel();
        resetAutoPlay();
      });
      indicatorsContainer.appendChild(indicator);
    }
  }

  const prevBtn = document.querySelector('.audience-carousel .prev-btn');
  const nextBtn = document.querySelector('.audience-carousel .next-btn');

  const handleNext = () => {
    if (isTransitioning) return;
    isTransitioning = true;
    currentIndex++;
    updateCarousel();

    setTimeout(() => {
      isTransitioning = false;
      if (currentIndex >= originalCount * 2) {
        currentIndex = originalCount;
        updateCarousel(true);
      }
    }, 500);
  };

  const handlePrev = () => {
    if (isTransitioning) return;
    isTransitioning = true;
    currentIndex--;
    updateCarousel();

    setTimeout(() => {
      isTransitioning = false;
      if (currentIndex < originalCount) {
        currentIndex = originalCount * 2 - 1;
        updateCarousel(true);
      }
    }, 500);
  };

  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      handleNext();
      resetAutoPlay();
    });
  }
  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      handlePrev();
      resetAutoPlay();
    });
  }

  // Position initial slide and handle screen resizes
  // Initialize immediately and also on window load/resize
  updateCarousel(true);
  window.addEventListener('load', () => updateCarousel(true));
  window.addEventListener('resize', () => updateCarousel(true));

  // Auto-play every 5s, pausing on hover
  let autoPlayInterval = setInterval(handleNext, 5000);
  const carouselContainer = document.querySelector('.audience-carousel');
  if (carouselContainer) {
    carouselContainer.addEventListener('mouseenter', () => clearInterval(autoPlayInterval));
    carouselContainer.addEventListener('mouseleave', () => {
      autoPlayInterval = setInterval(handleNext, 5000);
    });
  }
};

initAudienceCarousel();

