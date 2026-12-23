import { on, ready, find, styles } from 'domassist';
import Domodule from 'domodule';

const instances = new Map();
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const supportsClipPath = window.CSS && CSS.supports('clip-path', 'inset(0)');

const visibilityObserver = window.IntersectionObserver && new IntersectionObserver(entries => {
  entries.forEach(({ target, isIntersecting }) => {
    const instance = instances.get(target);
    instance.visible = isIntersecting;
    if (isIntersecting) {
      instance.onScroll();
    }
  });
});

const sizeObserver = window.ResizeObserver && new ResizeObserver(entries => {
  entries.forEach(({ target }) => instances.get(target).onResize());
});

function refresh() {
  instances.forEach(instance => instance.onResize());
}

let scrollPending = false;
on(window, 'scroll', () => {
  if (scrollPending || reducedMotion.matches) {
    return;
  }

  scrollPending = true;
  window.requestAnimationFrame(() => {
    scrollPending = false;
    instances.forEach(instance => {
      if (!visibilityObserver || instance.visible) {
        instance.onScroll();
      }
    });
  });
}, { passive: true });

on(window, 'resize', refresh);
on(window, 'orientationchange', refresh);
on(window, 'load', refresh);
if (reducedMotion.addEventListener) {
  reducedMotion.addEventListener('change', refresh);
} else {
  reducedMotion.addListener(refresh);
}

// Restore only the properties we control, leaving other inline edits intact.
function saveStyles({ style }, properties) {
  const saved = properties.map(name => [
    name, style.getPropertyValue(name), style.getPropertyPriority(name)
  ]);
  return () => saved.forEach(([name, value, priority]) => {
    style.setProperty(name, value, priority);
  });
}

class Domorallax extends Domodule {
  get defaults() {
    return {
      speed: 0.5,
      position: 'fixed'
    };
  }

  postInit() {
    this.options.speed = Math.min(2, Math.max(-1, parseFloat(this.options.speed)));
    this.image = this.el.children[0];
    this.media = this.options.on && window.matchMedia(this.options.on);
    this.onResize();
  }

  onResize() {
    const enabled = !reducedMotion.matches && (!this.media || this.media.matches);
    if (!enabled) {
      if (this.enabled) {
        this.restoreContainer();
        this.restoreImage();
        this.enabled = false;
      }
      return;
    }

    if (!this.enabled) {
      this.restoreImage = saveStyles(this.image, [
        'height', 'margin-top', 'left', 'width', 'top', 'pointer-events',
        'overflow', 'position', 'will-change', 'transform'
      ]);
      this.position = this.options.position;
      this.restoreContainer = this.prepareContainer();
      this.enabled = true;
    }

    this.calculate();
    this.onScroll();
  }

  prepareContainer() {
    // A transformed ancestor creates a containing block for fixed descendants.
    for (let parent = this.el; parent; parent = parent.parentElement) {
      if (window.getComputedStyle(parent).transform !== 'none') {
        this.position = 'absolute';
        const restore = saveStyles(this.el, ['transform']);
        this.el.style.transform = 'translateX(0) translateY(0)';
        return restore;
      }
    }

    if (this.position === 'fixed' && supportsClipPath) {
      const restore = saveStyles(this.el, ['clip-path']);
      this.el.style.clipPath = 'inset(0)';
      return restore;
    }

    return saveStyles(this.el, this.position === 'fixed' ? ['clip'] : []);
  }

  calculate() {
    const rect = this.el.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const elHeight = rect.height;
    if (this.position === 'fixed' && !supportsClipPath) {
      this.el.style.clip = `rect(0, ${rect.width}px, ${rect.height}px, 0)`;
    }

    const speed = this.options.speed;
    let scrollDist;
    let height = elHeight;

    if (speed < 0) {
      scrollDist = speed * Math.max(elHeight, viewportHeight);
    } else {
      scrollDist = speed * (elHeight + viewportHeight);
    }

    if (speed > 1) {
      height = Math.abs(scrollDist - viewportHeight);
    } else if (speed < 0) {
      height = scrollDist / speed + Math.abs(scrollDist);
    } else {
      height += Math.abs(viewportHeight - elHeight) * (1 - speed);
    }

    scrollDist /= 2;

    const marginTop = (viewportHeight - height) / 2;
    this.scrollDistance = scrollDist;

    styles(this.image, {
      height: `${height}px`,
      marginTop: `${marginTop}px`,
      left: `${rect.left}px`,
      width: `${rect.width}px`,
      top: 0,
      pointerEvents: 'none',
      overflow: 'hidden',
      position: this.position,
      willChange: 'transform'
    });
  }

  onScroll() {
    if (!this.enabled) {
      return;
    }

    const { top, height, bottom, left, right } = this.el.getBoundingClientRect();
    if (!visibilityObserver && (bottom < 0 || right < 0 ||
      top > window.innerHeight || left > window.innerWidth)) {
      return;
    }

    const fromViewportCenter = 1 - 2 * (window.innerHeight - top) / (window.innerHeight + height);
    let y = (this.scrollDistance * fromViewportCenter);

    if (this.position === 'absolute') {
      y -= top;
    }

    this.image.style.transform = `translate3d(0, ${y}px, 0)`;
  }
}

export default function discover() {
  find('[data-module="Domorallax"]').forEach(el => {
    if (el.dataset.moduleUid || !el.children.length) {
      return;
    }

    instances.set(el, new Domorallax(el));
    if (visibilityObserver) {
      visibilityObserver.observe(el);
    }
    if (sizeObserver) {
      sizeObserver.observe(el);
    }
  });
}

ready(discover);
