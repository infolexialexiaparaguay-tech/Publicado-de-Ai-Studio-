import { CODIGOS_PARAGUAY, type LawArticle, type LawCode } from './normativeIndex';

export { CODIGOS_PARAGUAY, type LawArticle, type LawCode };

export interface LegalCitation {
  art: string;
  label: string;
  url: string;
  text: string;
}

export const MATERIAS = [
  { id: 'Laboral', desc: 'Ley 213/93, 5804/17, CPL', count: 342 },
  { id: 'Civil', desc: 'Ley 1183/85, Ley 1/92', count: 521 },
  { id: 'Procesal Civil', desc: 'Ley 1337/88 (CPC)', count: 294 },
  { id: 'Comercial', desc: 'Ley 1034/83, Sociedades', count: 164 },
  { id: 'Penal', desc: 'Ley 1160/97, 3440/08', count: 189 },
  { id: 'Procesal Penal', desc: 'Ley 1286/98 (CPP)', count: 215 },
  { id: 'Constitucional', desc: 'CN 1992, Amparos', count: 142 },
  { id: 'Administrativo', desc: 'Función y Contrataciones', count: 118 },
  { id: 'Contencioso Administrativo', desc: 'Ley 1462/35', count: 84 },
  { id: 'Tributario', desc: 'Ley 6380/19 DNIT', count: 156 },
  { id: 'Electoral', desc: 'Ley 834/96 TSJE', count: 96 },
  { id: 'Niñez', desc: 'Ley 1680/01 (CNA)', count: 112 },
  { id: 'Notarial', desc: 'Ley 879/81 COJ', count: 74 },
  { id: 'Registral', desc: 'DGRP y Propiedad', count: 68 },
];

export const FALLBACK_CHAT_DATABASE: Record<string, LegalCitation[]> = {
  Laboral: [
    {
      text: 'El preaviso en la terminación del contrato por tiempo indefinido está regulado en el Código del Trabajo (Ley 213/93, Art. 87): 30 días hasta 1 año, 45 días de 1 a 5 años, 60 días de 5 a 10 años y 90 días con más de 10 años. La indemnización por despido injustificado es de 15 salarios diarios por año o fracción superior a 6 meses (Art. 91 CT).',
      art: 'Arts. 87 y 91 Ley 213/93',
      label: 'Código del Trabajo · BACN',
      url: 'https://www.bacn.gov.py/leyes-paraguayas',
    },
  ],
  Civil: [
    {
      text: 'En materia contractual, el Art. 715 del Código Civil Paraguayo (Ley 1183/85) consagra la fuerza obligatoria de los contratos celebrados conforme a derecho, sujetos al principio de buena fe y al control contra cláusulas lesivas (Art. 671 CC).',
      art: 'Arts. 671 y 715 Ley 1183/85',
      label: 'Código Civil · BACN',
      url: 'https://www.bacn.gov.py/leyes-paraguayas',
    },
  ],
  Penal: [
    {
      text: 'El Código Penal Paraguayo (Ley 1160/97 modificada por Ley 3440/08) tipifica la Estafa en su Art. 187 y la Lesión de Confianza en el Art. 192, exigiendo la verificación de cada elemento objetivo y subjetivo del tipo penal.',
      art: 'Arts. 187 y 192 Ley 1160/97',
      label: 'CSJ Legislación PY',
      url: 'https://www.csj.gov.py/legislacion',
    },
  ],
};
