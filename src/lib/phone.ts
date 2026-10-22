export type Operator = "airtel" | "moov";

export interface CleanPhoneResult {
  isValid: boolean;
  operator?: Operator;
  formattedLocal: string; // Ex: "077244998" (9 chiffres avec 0)
  formattedSingPay: string; // Format compact 8 chiffres sans le 0 initial: "77244998"
  formattedInternational: string; // Ex: "24177244998"
  error?: string;
}

export function cleanAndValidateGabonPhone(
  rawInput: string,
  expectedOperator?: Operator
): CleanPhoneResult {
  if (!rawInput) {
    return {
      isValid: false,
      formattedLocal: "",
      formattedSingPay: "",
      formattedInternational: "",
      error: "Veuillez renseigner un numéro de téléphone.",
    };
  }

  // 1. Suppression des espaces, tirets, points, parenthèses
  let cleaned = rawInput.replace(/[\s\-\.\(\)]/g, "");

  // 2. Retrait du préfixe international "+241" ou "00241" ou "241"
  if (cleaned.startsWith("+241")) {
    cleaned = cleaned.slice(4);
  } else if (cleaned.startsWith("00241")) {
    cleaned = cleaned.slice(5);
  } else if (cleaned.startsWith("241") && cleaned.length > 9) {
    cleaned = cleaned.slice(3);
  }

  // 3. Normalisation vers 9 chiffres (avec le 0 initial)
  // Si l'étudiant a tapé "77244998" (8 chiffres), on ajoute le "0" -> "077244998"
  if (cleaned.length === 8 && (cleaned.startsWith("7") || cleaned.startsWith("6"))) {
    cleaned = "0" + cleaned;
  }

  // Doit comporter exactement 9 chiffres
  if (!/^\d{9}$/.test(cleaned)) {
    return {
      isValid: false,
      formattedLocal: cleaned,
      formattedSingPay: "",
      formattedInternational: "",
      error: "Le numéro doit comporter 9 chiffres (ex: 077 24 49 98).",
    };
  }

  // 4. Détection de l'opérateur selon le préfixe
  const prefix = cleaned.slice(0, 3);
  let detectedOperator: Operator | null = null;

  if (["074", "077", "076"].includes(prefix)) {
    detectedOperator = "airtel";
  } else if (["065", "062", "066"].includes(prefix)) {
    detectedOperator = "moov";
  } else {
    return {
      isValid: false,
      formattedLocal: cleaned,
      formattedSingPay: "",
      formattedInternational: "",
      error: `Préfixe inconnu (${prefix}). Utilisez 074/077/076 pour Airtel ou 065/062/066 pour Moov.`,
    };
  }

  // Vérification de la cohérence avec l'opérateur sélectionné à l'écran
  if (expectedOperator && detectedOperator !== expectedOperator) {
    const opName = expectedOperator === "airtel" ? "Airtel Money" : "Moov Money";
    return {
      isValid: false,
      formattedLocal: cleaned,
      formattedSingPay: "",
      formattedInternational: "",
      error: `Ce numéro appartient à ${detectedOperator === "airtel" ? "Airtel" : "Moov"}, mais vous avez sélectionné ${opName}.`,
    };
  }

  const withoutLeadingZero = cleaned.slice(1); // Ex: "77244998"

  return {
    isValid: true,
    operator: detectedOperator,
    formattedLocal: cleaned, // "077244998"
    formattedSingPay: withoutLeadingZero, // "77244998" (standard attendu par l'API SingPay)
    formattedInternational: `241${withoutLeadingZero}`, // "24177244998"
  };
}
