import path from "path";

/** @type {import("next-i18next").UserConfig} */
const config = {
  i18n: {
    locales: ["el", "en"],
    defaultLocale: "el",
  },
  localePath: path.resolve("./public/locales"),
};

export default config;
