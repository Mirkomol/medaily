export const THEME_KEY = "medaily-theme";

/** Sahifa chizilishidan oldin ishlaydi, shunda rang miltillamaydi. */
export const themeScript = `try{var t=localStorage.getItem("${THEME_KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;
