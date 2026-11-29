/**
 * Domaine certification — documents d'agrément de LO Multimédia.
 *
 * Le fichier d'origine n'est jamais exposé : la page demande un aperçu, reçoit
 * une adresse à usage unique valable deux minutes, et dessine l'image dans un
 * canevas en y incrustant un filigrane daté et référencé.
 */
export type { Certification, CertificationPreview, CertificationVerification } from "./types";
export { certificationApi } from "./api";
export {
  certificationKeys,
  useCertifications,
  useCertificationPreview,
  useVerifyCertification,
} from "./hooks";
export { CertificatePreview } from "./components/CertificatePreview";
export { CertificationVerifyPage } from "./pages/CertificationVerifyPage";
