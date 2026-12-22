/** Expérience : la caméra suit le défilement, chapitre par chapitre */
const STORY_VIEWS = ['global', 'portrait', 'global', 'engrave', 'portrait'];

function setStoryChapter(i, force) {
  if (i === state.storyCh && !force) return;
  state.storyCh = i;
  [...$('story-dots').children].forEach((dot, k) => {
    if (k === i) dot.setAttribute('aria-current', 'true');
    else dot.removeAttribute('aria-current');
  });
  setCameraView(STORY_VIEWS[i]);
  layoutShift();
  remount();
}

const goToChapter = i => {
  const panel = $('panel-story');
  panel.scrollTo({ top: i * panel.clientHeight, behavior: 'smooth' });
};

function initStory() {
  const panel = $('panel-story');
  setHTML(
    $('story-dots'),
    STORY_VIEWS.map((_, i) => html`<button data-action="goToChapter:${i}" aria-label="Chapitre ${i + 1}"></button>`),
  );
  panel.addEventListener(
    'scroll',
    () => {
      anim.scroll = panel.scrollTop / Math.max(1, panel.scrollHeight - panel.clientHeight);
      setStoryChapter(Math.round(anim.scroll * (STORY_VIEWS.length - 1)));
    },
    { passive: true },
  );
}
