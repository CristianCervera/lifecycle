import type { Locale } from '../lib/types';
import { owner } from './owner';

export type LegalBlock = string | { list: string[] };
export interface LegalSection {
  id: string;
  title: string;
  blocks: LegalBlock[];
}
export interface LegalDoc {
  title: string;
  intro: string;
  sections: LegalSection[];
}
export type LegalKind = 'privacy' | 'terms';

const missing = { es: '(pendiente de completar)', en: '(to be completed)' };

function ownerLines(lang: Locale) {
  const m = missing[lang];
  const es = lang === 'es';
  return [
    `${es ? 'Titular' : 'Owner'}: ${owner.name ?? m}`,
    `${es ? 'NIF' : 'Tax ID'}: ${owner.taxId ?? m}`,
    `${es ? 'Dirección' : 'Address'}: ${owner.address ?? m}`,
    `${es ? 'Correo de contacto' : 'Contact email'}: ${owner.email ?? m}`,
  ];
}

const contact = (lang: Locale) => owner.email ?? missing[lang];

function privacyEs(): LegalDoc {
  return {
    title: 'Política de privacidad',
    intro:
      'En Lifecycle tratamos datos muy personales: los de tu ciclo, que son datos de salud. Esta política explica, de forma clara, qué datos usamos, para qué, quién puede verlos y qué derechos tienes, conforme al Reglamento General de Protección de Datos (RGPD) y a la Ley Orgánica 3/2018 (LOPDGDD).',
    sections: [
      { id: 'responsable', title: '1. Responsable del tratamiento', blocks: [{ list: ownerLines('es') }] },
      {
        id: 'datos',
        title: '2. Qué datos tratamos',
        blocks: [
          {
            list: [
              'Datos de tu cuenta: nombre, apellidos, email, idioma, contraseña (guardada cifrada, nunca en claro) y, si la subes, tu foto de perfil.',
              'Datos de tu ciclo (datos de salud): sangrado, sensación, aspecto del flujo, día de Cúspide, sellos, relaciones y las notas que escribas.',
              'Mensajes del chat con tu instructor y las citas que se agenden (fecha, enlace de videollamada y notas visibles para ti).',
              'Notas privadas de tu instructor sobre días de tu gráfica y sobre las sesiones. Solo las ve el personal (instructor y administrador).',
              'Documento de consentimiento firmado con tu certificado digital y los datos del certificado (nombre del firmante y número de serie).',
              'Si activas las notificaciones: la suscripción técnica de tu navegador y la hora de tus recordatorios.',
              'Datos técnicos necesarios para que el servicio funcione y sea seguro: cookie de sesión, dirección IP y registros del servidor.',
            ],
          },
        ],
      },
      {
        id: 'finalidades',
        title: '3. Para qué los usamos y con qué base legal',
        blocks: [
          {
            list: [
              'Prestarte el servicio (tu gráfica, recordatorios, chat, citas y exportaciones): ejecución del contrato que aceptas al registrarte (art. 6.1.b RGPD).',
              'Tratar tus datos de salud: tu consentimiento explícito (art. 9.2.a RGPD), que das al registrarte y, si tienes instructor, al firmar el documento de consentimiento. Puedes retirarlo cuando quieras eliminando tu cuenta o pidiéndolo por correo.',
              'Enviarte correos del servicio (bienvenida, recuperación de contraseña): ejecución del contrato.',
              'Mantener la seguridad y evitar abusos (por ejemplo, limitar intentos de acceso): interés legítimo (art. 6.1.f RGPD).',
            ],
          },
          'No usamos tus datos para publicidad, no hacemos perfiles comerciales y no los vendemos ni cedemos a terceros con fines propios.',
        ],
      },
      {
        id: 'acceso',
        title: '4. Quién puede ver tus datos',
        blocks: [
          {
            list: [
              'Tú.',
              'La cuenta que vincules contigo: compartís la misma gráfica.',
              'Tu instructor asignado, solo después de que firmes el documento de consentimiento. Antes de eso únicamente puede hablar contigo por el chat.',
              'El administrador de Lifecycle, para gestionar cuentas y asignar instructores.',
              'Proveedores que tratan datos por nuestra cuenta (encargados del tratamiento), con contrato y solo para prestar el servicio: alojamiento de la aplicación y la base de datos (Render), envío de correos (Resend) y los servicios de notificaciones de tu navegador (Google, Apple o Mozilla, que solo reciben el texto de cada aviso). La tipografía de la aplicación se descarga de Google Fonts, que recibe tu dirección IP.',
              'Si una cita usa Google Meet, la videollamada se rige por las condiciones de Google.',
            ],
          },
          'Algunos de estos proveedores pueden estar fuera del Espacio Económico Europeo. En ese caso la transferencia se ampara en garantías adecuadas: el Marco de Privacidad de Datos UE-EE. UU. o las cláusulas contractuales tipo de la Comisión Europea.',
        ],
      },
      {
        id: 'conservacion',
        title: '5. Cuánto tiempo los guardamos',
        blocks: [
          'Mientras mantengas tu cuenta. Si la eliminas desde Ajustes, borramos al momento tu cuenta, tu gráfica, tus mensajes, tus citas, tu foto y tus documentos. Las copias de seguridad del proveedor se sobrescriben en sus ciclos ordinarios.',
          'Solo conservaríamos algún dato durante más tiempo si una ley nos obligara, y únicamente durante el plazo exigido.',
        ],
      },
      {
        id: 'derechos',
        title: '6. Tus derechos',
        blocks: [
          'Puedes ejercer en cualquier momento tus derechos de acceso, rectificación, supresión, oposición, limitación del tratamiento y portabilidad, y retirar tu consentimiento:',
          {
            list: [
              'Desde la propia aplicación: edita tus datos en Perfil, descarga una copia de todos tus datos o elimina tu cuenta en Ajustes.',
              `Escribiendo a ${contact('es')}. Te responderemos en el plazo máximo de un mes.`,
              'Si crees que no hemos tratado bien tus datos, puedes reclamar ante la Agencia Española de Protección de Datos (www.aepd.es).',
            ],
          },
        ],
      },
      {
        id: 'seguridad',
        title: '7. Seguridad',
        blocks: [
          'Las comunicaciones van cifradas (HTTPS); las contraseñas se guardan con un algoritmo de hash robusto; la sesión usa una cookie protegida que no puede leer ningún script; las fotos y los calendarios se sirven con direcciones secretas imposibles de adivinar, y el personal solo accede a lo necesario para su función.',
        ],
      },
      {
        id: 'cookies',
        title: '8. Cookies y almacenamiento en tu dispositivo',
        blocks: [
          'Solo usamos lo estrictamente necesario para que la aplicación funcione, por lo que no necesitamos pedirte permiso para ello (art. 22.2 LSSI):',
          {
            list: [
              'Cookie «lc_rt»: mantiene tu sesión iniciada. Caduca al cerrar sesión o al cabo de unos días sin uso.',
              'Almacenamiento local del navegador: tu tema (claro/oscuro), tu idioma y si ocultaste el aviso para instalar la app.',
              'Caché de la aplicación instalable (service worker): guarda los archivos de la app, nunca tus datos de salud.',
            ],
          },
          'No usamos cookies de analítica, de publicidad ni de redes sociales.',
        ],
      },
      {
        id: 'menores',
        title: '9. Menores',
        blocks: ['Para usar Lifecycle debes tener al menos 14 años (art. 7 LOPDGDD). Si eres menor de edad, habla antes con tus padres o tutores.'],
      },
      {
        id: 'cambios',
        title: '10. Cambios en esta política',
        blocks: ['Si cambiamos algo importante te lo avisaremos en la aplicación. La fecha de la versión vigente figura al principio de esta página.'],
      },
    ],
  };
}

function termsEs(): LegalDoc {
  return {
    title: 'Términos y condiciones',
    intro:
      'Estas condiciones regulan el uso de Lifecycle, una aplicación para registrar tus observaciones con el Método de la Ovulación Billings y compartirlas, si quieres, con un instructor. Al crear tu cuenta las aceptas; léelas con calma.',
    sections: [
      { id: 'titular', title: '1. Quiénes somos', blocks: [{ list: ownerLines('es') }] },
      {
        id: 'servicio',
        title: '2. Qué es Lifecycle',
        blocks: [
          'Lifecycle es una herramienta de registro y aprendizaje del Método de la Ovulación Billings: te ayuda a anotar cada día tus observaciones, ver tu gráfica y aplicar las reglas del método, y te permite comunicarte con tu instructor.',
          'Lifecycle no es un producto sanitario ni sustituye el consejo de un profesional de la salud. Las indicaciones que muestra se calculan a partir de lo que tú registras: su utilidad depende de que observes y anotes correctamente y de que conozcas el método, idealmente con un instructor acreditado. Ante cualquier duda sobre tu salud, consulta a tu médico.',
        ],
      },
      {
        id: 'cuenta',
        title: '3. Tu cuenta',
        blocks: [
          {
            list: [
              'Puedes registrarte tú o puede crear tu cuenta el administrador o un instructor. En ese caso recibirás una contraseña inicial que podrás cambiar en Perfil.',
              'Debes tener al menos 14 años y dar datos veraces.',
              'Eres responsable de guardar tu contraseña. Si sospechas que alguien la conoce, cámbiala o avísanos.',
              'Puedes eliminar tu cuenta en cualquier momento desde Ajustes.',
            ],
          },
        ],
      },
      {
        id: 'vinculadas',
        title: '4. Cuentas vinculadas',
        blocks: [
          'Puedes vincular tu cuenta con la de otra persona. Las dos veréis y podréis editar la misma gráfica, y cada una hablará con el instructor como persona distinta. Cualquiera de las dos puede deshacer la vinculación; la gráfica se queda con su titular.',
        ],
      },
      {
        id: 'instructores',
        title: '5. Instructores y consentimiento',
        blocks: [
          'Un instructor solo puede ver tu gráfica después de que firmes, con tu certificado digital, el documento de consentimiento. Los instructores se comprometen a usar tus datos únicamente para acompañarte en el aprendizaje del método y a guardar confidencialidad. Las videollamadas se hacen con servicios externos (como Google Meet), sujetos a sus propias condiciones.',
        ],
      },
      {
        id: 'uso',
        title: '6. Uso aceptable',
        blocks: [
          'Te comprometes a no usar Lifecycle para fines ilícitos, a no acceder a cuentas ajenas, a no intentar vulnerar la seguridad del servicio y a tratar con respeto a las demás personas en el chat. Podemos suspender una cuenta que incumpla estas normas, avisándote salvo que la ley o la urgencia lo impidan.',
        ],
      },
      {
        id: 'contenidos',
        title: '7. Tus datos y nuestros contenidos',
        blocks: [
          'Tus registros, mensajes y fotos son tuyos: solo los usamos para prestarte el servicio, como explica la Política de privacidad, y puedes descargarlos cuando quieras. Los textos, el diseño y el software de Lifecycle están protegidos por la propiedad intelectual y no pueden copiarse ni reutilizarse sin permiso.',
        ],
      },
      {
        id: 'disponibilidad',
        title: '8. Disponibilidad y cambios del servicio',
        blocks: [
          'Trabajamos para que Lifecycle funcione siempre, pero puede haber interrupciones por mantenimiento o causas ajenas. Podemos mejorar o modificar funciones; si un cambio te afecta de forma importante, te avisaremos.',
        ],
      },
      {
        id: 'responsabilidad',
        title: '9. Responsabilidad',
        blocks: [
          'Respondemos de los daños causados por nuestro dolo o negligencia conforme a la ley. No respondemos de las decisiones que tomes basándote solo en la aplicación, de los registros incorrectos ni de los servicios de terceros (correo, videollamadas, notificaciones del navegador). Nada en estas condiciones limita los derechos que te reconoce la normativa de consumidores.',
        ],
      },
      {
        id: 'ley',
        title: '10. Ley aplicable y contacto',
        blocks: [
          `Estas condiciones se rigen por la ley española. Si eres consumidor, serán competentes los juzgados de tu domicilio. Para cualquier duda o reclamación, escríbenos a ${contact('es')}.`,
          'Si cambiamos estas condiciones te avisaremos en la aplicación antes de que entren en vigor.',
        ],
      },
    ],
  };
}

function privacyEn(): LegalDoc {
  return {
    title: 'Privacy policy',
    intro:
      'Lifecycle handles very personal data: your cycle observations, which are health data. This policy explains clearly what data we use, why, who can see it and which rights you have, under the General Data Protection Regulation (GDPR) and Spanish Organic Law 3/2018 (LOPDGDD).',
    sections: [
      { id: 'controller', title: '1. Data controller', blocks: [{ list: ownerLines('en') }] },
      {
        id: 'data',
        title: '2. What data we process',
        blocks: [
          {
            list: [
              'Account data: first and last name, email, language, password (stored hashed, never in plain text) and, if you upload one, your profile photo.',
              'Cycle data (health data): bleeding, sensation, appearance, Peak day, stamps, intercourse and the notes you write.',
              'Chat messages with your instructor and scheduled appointments (date, video call link and notes visible to you).',
              'Private notes of your instructor about days of your chart and about sessions. Only staff (instructor and administrator) can see them.',
              'The consent document signed with your digital certificate and the certificate data (signer name and serial number).',
              'If you enable notifications: your browser’s technical subscription and the time of your reminders.',
              'Technical data needed for the service to work securely: session cookie, IP address and server logs.',
            ],
          },
        ],
      },
      {
        id: 'purposes',
        title: '3. Why we use it and on what legal basis',
        blocks: [
          {
            list: [
              'Providing the service (your chart, reminders, chat, appointments and exports): performance of the contract you accept when signing up (art. 6.1.b GDPR).',
              'Processing your health data: your explicit consent (art. 9.2.a GDPR), given when you sign up and, if you have an instructor, when you sign the consent document. You can withdraw it at any time by deleting your account or emailing us.',
              'Sending service emails (welcome, password reset): performance of the contract.',
              'Keeping the service secure and preventing abuse (e.g. limiting sign-in attempts): legitimate interest (art. 6.1.f GDPR).',
            ],
          },
          'We do not use your data for advertising, we do not build commercial profiles and we never sell or share it with third parties for their own purposes.',
        ],
      },
      {
        id: 'access',
        title: '4. Who can see your data',
        blocks: [
          {
            list: [
              'You.',
              'The account you link with yours: you share the same chart.',
              'Your assigned instructor, only after you sign the consent document. Until then they can only chat with you.',
              'The Lifecycle administrator, to manage accounts and assign instructors.',
              'Providers processing data on our behalf (processors), under contract and only to run the service: app and database hosting (Render), email delivery (Resend) and your browser’s notification services (Google, Apple or Mozilla, which only receive the text of each notification). The app’s fonts are downloaded from Google Fonts, which receives your IP address.',
              'If an appointment uses Google Meet, the video call is governed by Google’s terms.',
            ],
          },
          'Some of these providers may be located outside the European Economic Area. In that case transfers rely on appropriate safeguards: the EU-US Data Privacy Framework or the European Commission’s standard contractual clauses.',
        ],
      },
      {
        id: 'retention',
        title: '5. How long we keep it',
        blocks: [
          'For as long as you keep your account. If you delete it from Settings, we immediately erase your account, chart, messages, appointments, photo and documents. The provider’s backups are overwritten in their ordinary cycles.',
          'We would only keep some data longer if a law required it, and only for the period it requires.',
        ],
      },
      {
        id: 'rights',
        title: '6. Your rights',
        blocks: [
          'At any time you can exercise your rights of access, rectification, erasure, objection, restriction and portability, and withdraw your consent:',
          {
            list: [
              'In the app: edit your details in Profile, download a copy of all your data or delete your account in Settings.',
              `By emailing ${contact('en')}. We will answer within one month at the latest.`,
              'If you think we have not handled your data properly, you can complain to the Spanish Data Protection Agency (www.aepd.es).',
            ],
          },
        ],
      },
      {
        id: 'security',
        title: '7. Security',
        blocks: [
          'Communications are encrypted (HTTPS); passwords are stored with a strong hashing algorithm; the session uses a protected cookie that no script can read; photos and calendars are served from secret, unguessable addresses, and staff only access what their role requires.',
        ],
      },
      {
        id: 'cookies',
        title: '8. Cookies and storage on your device',
        blocks: [
          'We only use what is strictly necessary for the app to work, so we do not need to ask for your permission (art. 22.2 of the Spanish LSSI):',
          {
            list: [
              '“lc_rt” cookie: keeps you signed in. It expires when you sign out or after some days without use.',
              'Browser local storage: your theme (light/dark), your language and whether you hid the install suggestion.',
              'Installable app cache (service worker): stores the app files, never your health data.',
            ],
          },
          'We use no analytics, advertising or social media cookies.',
        ],
      },
      {
        id: 'minors',
        title: '9. Minors',
        blocks: ['You must be at least 14 years old to use Lifecycle (art. 7 LOPDGDD). If you are a minor, talk to your parents or guardians first.'],
      },
      {
        id: 'changes',
        title: '10. Changes to this policy',
        blocks: ['If we change anything important we will let you know in the app. The date of the current version is shown at the top of this page.'],
      },
    ],
  };
}

function termsEn(): LegalDoc {
  return {
    title: 'Terms and conditions',
    intro:
      'These terms govern the use of Lifecycle, an app to record your observations with the Billings Ovulation Method and, if you wish, share them with an instructor. By creating your account you accept them; please read them carefully.',
    sections: [
      { id: 'owner', title: '1. Who we are', blocks: [{ list: ownerLines('en') }] },
      {
        id: 'service',
        title: '2. What Lifecycle is',
        blocks: [
          'Lifecycle is a recording and learning tool for the Billings Ovulation Method: it helps you note your observations every day, see your chart and apply the rules of the method, and lets you talk to your instructor.',
          'Lifecycle is not a medical device and does not replace advice from a health professional. What it shows is calculated from what you record: its usefulness depends on observing and recording correctly and on knowing the method, ideally with an accredited instructor. If you have any doubt about your health, see your doctor.',
        ],
      },
      {
        id: 'account',
        title: '3. Your account',
        blocks: [
          {
            list: [
              'You can sign up yourself, or the administrator or an instructor can create your account. In that case you will receive an initial password that you can change in Profile.',
              'You must be at least 14 years old and provide truthful information.',
              'You are responsible for keeping your password safe. If you suspect someone knows it, change it or tell us.',
              'You can delete your account at any time from Settings.',
            ],
          },
        ],
      },
      {
        id: 'linked',
        title: '4. Linked accounts',
        blocks: [
          'You can link your account with another person’s. Both of you will see and can edit the same chart, and each will talk to the instructor as a different person. Either of you can unlink; the chart stays with its owner.',
        ],
      },
      {
        id: 'instructors',
        title: '5. Instructors and consent',
        blocks: [
          'An instructor can only see your chart after you sign the consent document with your digital certificate. Instructors undertake to use your data only to accompany you in learning the method and to keep it confidential. Video calls use external services (such as Google Meet), subject to their own terms.',
        ],
      },
      {
        id: 'use',
        title: '6. Acceptable use',
        blocks: [
          'You agree not to use Lifecycle for unlawful purposes, not to access other people’s accounts, not to try to break the security of the service and to treat others with respect in the chat. We may suspend an account that breaks these rules, letting you know unless the law or urgency prevents it.',
        ],
      },
      {
        id: 'content',
        title: '7. Your data and our content',
        blocks: [
          'Your records, messages and photos are yours: we only use them to provide the service, as the Privacy policy explains, and you can download them whenever you want. Lifecycle’s texts, design and software are protected by intellectual property and may not be copied or reused without permission.',
        ],
      },
      {
        id: 'availability',
        title: '8. Availability and changes',
        blocks: [
          'We work to keep Lifecycle always available, but there may be interruptions for maintenance or reasons beyond our control. We may improve or change features; if a change significantly affects you, we will let you know.',
        ],
      },
      {
        id: 'liability',
        title: '9. Liability',
        blocks: [
          'We are liable for damage caused by our wilful misconduct or negligence as provided by law. We are not liable for decisions you make relying only on the app, for incorrect records or for third-party services (email, video calls, browser notifications). Nothing in these terms limits your rights under consumer protection law.',
        ],
      },
      {
        id: 'law',
        title: '10. Governing law and contact',
        blocks: [
          `These terms are governed by Spanish law. If you are a consumer, the courts of your place of residence will have jurisdiction. For any question or complaint, email us at ${contact('en')}.`,
          'If we change these terms we will let you know in the app before they take effect.',
        ],
      },
    ],
  };
}

export function legalDoc(kind: LegalKind, lang: Locale): LegalDoc {
  if (kind === 'privacy') return lang === 'es' ? privacyEs() : privacyEn();
  return lang === 'es' ? termsEs() : termsEn();
}
