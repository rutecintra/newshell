export const TONES = ["#2e6b5b", "#3c5896", "#9a3d1c", "#75478a", "#5d6328"];

// Initials from the capitalised words of an outlet name, plus a stable colour index.
export function avatarParts(name) {
  const words = name.split(/\s+/).filter((word) => /^\p{Lu}/u.test(word));
  const initials = (words.length > 0 ? words : [name]).slice(0, 2).map((word) => word[0]).join("");
  const tone = [...name].reduce((sum, char) => sum + char.charCodeAt(0), 0) % TONES.length;
  return { initials, tone };
}
