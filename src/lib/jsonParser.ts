export const jsonParser = (text: string) => {
  return text.replaceAll("```", "").replaceAll("json", "");
};
