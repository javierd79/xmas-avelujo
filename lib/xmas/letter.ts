import type { Gender } from '@/lib/data/types'

/**
 * Texto de la Tarjeta de Navidad 2026, tal como viene en el PDF aprobado
 * ("TARJETA DE NAVIDAD 2026"). No editar sin la aprobación de Luis José.
 */
export const LETTER = {
  title: 'Luz, Gratitud y Esperanza.',
  verse: '“El Dios de la esperanza los llene de toda alegría y paz a ustedes que creen en él.”',
  verseSource: 'Romanos 15:13',
  firstParagraph:
    '¡Qué alegría llegar al cierre de este año agradeciendo infinitamente a Dios por el regalo de la vida! Doy gracias por su cuidado constante y, con el corazón rebosante, por la salud de mi madre, mi mayor motor. Ha sido un año de aprendizajes valiosos: soltar idealismos, reconciliarme conmigo mismo, aprender a cuidarme más y celebrar lo sencillo y verdadero. Hoy sigo caminando con una sonrisa, humildad, comprensión y mucha fe.',
  /** Segundo párrafo en tres tramos: el del medio va en negrita, como en el PDF. */
  secondParagraph: {
    before: 'Esta Navidad nos invita a brindar por lo que realmente importa: ',
    emphasis: 'lo material pasa, pero las personas y los afectos permanecen',
    after:
      '; de nada sirve tenerlo todo si nos apartamos del amor de Dios. Que este nuevo año nos regale más abrazos, menos distancias y la alegría de sumar voluntades para contribuir a ser ciudadanos ejemplares en este país que tanto nos necesita.',
  },
  wish: '¡Feliz Navidad y un venturoso Año Nuevo 2027, llenos de luz, paz y bendición!',
  closing: 'Con todo mi afecto,',
  author: 'Luis José Avendaño',
  /** Saludo cuando no hay destinatario (enlace sin invitado). */
  genericGreeting: 'Querida familia, hermanos de la vida y amigos',
} as const

/** El saludo en dos partes, para componerlo con dos tipografías. */
export function salutationFor(gender: Gender | null | undefined): string {
  return gender === 'male' ? 'Querido' : gender === 'female' ? 'Querida' : 'Querido/a'
}

export const MUSIC = {
  src: '/xmas/musica/noche-de-paz.mp3',
  // CC BY 3.0: el crédito es obligatorio y va al pie de la carta.
  credit: '“Silent Night” al piano, Kevin MacLeod (incompetech.com) · CC BY 3.0',
} as const

export function greetingFor(name: string | null | undefined, gender: Gender | null | undefined): string {
  const cleaned = name?.trim().replace(/\s+/g, ' ')
  if (!cleaned) return LETTER.genericGreeting
  const salutation = salutationFor(gender)
  return `${salutation} ${cleaned}`
}
