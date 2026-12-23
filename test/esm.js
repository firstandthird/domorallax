import Domodule from 'domodule';
import discover from '../index.js';

export function discoverWithHost() {
  discover();
  const el = document.querySelector('[data-module="Domorallax"]');
  return Domodule.getInstance(el) instanceof Domodule;
}
