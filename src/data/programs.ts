// Готові програми тренувань. Людина обирає одну; дні програми потім можна змінити під себе.
import { BICEPS, Block, DayTemplate, defaultTemplates, MID_DELT, registerCatalogDays, TRICEPS } from './templates';
import { tr } from '../i18n';

export type Program = {
  id: string;
  /** Загальна назва програми */
  name: string;
  /** Одним рядком: скільки днів і в чому суть */
  tagline: string;
  /** Кому і як підходить */
  about: string;
  days: DayTemplate[];
};

const C = ['#D8B25A', '#EFE4CC', '#D9764A', '#9DB06A', '#B07BC0'];
const day = (id: string, n: number, name: string, blocks: Block[]): DayTemplate => ({
  id, short: tr("День {0}", n), name, color: C[(n - 1) % C.length], blocks,
});

const LEGS_Q: Block = { title: tr("Квадрицепс"), ids: ['squat', 'leg-press', 'hack-squat', 'smith-squat', 'front-squat', 'goblet-squat', 'leg-ext', 'bulgarian', 'lunges'] };
const LEGS_H: Block = { title: tr("Задня поверхня стегна"), ids: ['rdl', 'leg-curl', 'leg-curl-seated', 'leg-curl-lying', 'good-morning', 'hyperext'] };
const GLUTES: Block = { title: tr("Сідниці"), ids: ['hip-thrust', 'glute-machine', 'bulgarian', 'cable-kickback', 'abductor'] };
const CALVES: Block = { title: tr("Ікри"), ids: ['calf-raise', 'calf-seated', 'calf-leg-press'] };
const CHEST: Block = { title: tr("Груди"), ids: ['bench', 'db-bench', 'chest-press', 'smith-bench', 'hammer-chest', 'dips'] };
const CHEST_UP: Block = { title: tr("Верх грудей"), ids: ['incline', 'incline-db', 'smith-incline', 'incline-machine', 'incline-flyes', 'crossover-low'] };
const CHEST_ISO: Block = { title: tr("Розведення"), ids: ['pec-deck', 'flyes', 'crossover', 'incline-flyes'] };
const BACK_W: Block = { title: tr("Ширина спини"), ids: ['pullup', 'lat-pulldown', 'lat-narrow', 'lat-reverse', 'hammer-pulldown', 'assisted-pullup', 'chinup', 'straight-pulldown'] };
const BACK_T: Block = { title: tr("Товщина спини"), ids: ['bb-row', 't-bar-row', 'cable-row', 'hammer-row', 'machine-row', 'chest-row', 'db-row'] };
const TRAPS: Block = { title: tr("Трапеція"), ids: ['bb-shrug', 'db-shrug'] };
const SH_PRESS: Block = { title: tr("Жим на плечі"), ids: ['ohp', 'db-press', 'shoulder-press', 'smith-ohp', 'arnold'] };
const REAR: Block = { title: tr("Задня дельта"), ids: ['face-pull', 'reverse-pec', 'rear-delt', 'cable-rear'] };
const ABS: Block = { title: tr("Прес"), ids: ['hanging-raise', 'cable-crunch', 'crunch', 'plank', 'ab-wheel', 'machine-crunch'] };

export const programs: Program[] = [
  {
    id: 'antag',
    name: tr("Антагоністи"),
    tagline: tr("3 дні: груди зі спиною двічі, ноги з плечима раз"),
    about: tr("Груди тренуються в парі зі спиною: поки одні м’язи працюють, протилежні відпочивають. Два таких дні з різним акцентом і окремий день ніг і плечей."),
    days: defaultTemplates,
  },
  {
    id: 'fullbody',
    name: tr("Фулбоді"),
    tagline: tr("3 дні: усе тіло щоразу"),
    about: tr("Кожне тренування на все тіло, але з різними базовими вправами. Добре для старту і коли можеш ходити лише 2–3 рази на тиждень."),
    days: [
      day('fb-a', 1, tr("Присід + жим лежачи + тяга в нахилі"), [LEGS_Q, CHEST, BACK_T, MID_DELT, BICEPS]),
      day('fb-b', 2, tr("Румунська тяга + жим на похилій + верхній блок"), [LEGS_H, CHEST_UP, BACK_W, SH_PRESS, TRICEPS]),
      day('fb-c', 3, tr("Жим ногами + бруси + підтягування"), [GLUTES, CHEST_ISO, BACK_W, REAR, ABS]),
    ],
  },
  {
    id: 'ul',
    name: tr("Верх / низ"),
    tagline: tr("4 дні: верх і низ тіла по черзі"),
    about: tr("Чергуєш день верху тіла з днем ніг. Кожна група м’язів отримує навантаження двічі на тиждень."),
    days: [
      day('ul-u1', 1, tr("Верх: жими й тяги, важко"), [CHEST, BACK_T, SH_PRESS, BICEPS, TRICEPS]),
      day('ul-l1', 2, tr("Низ: присід і квадрицепс"), [LEGS_Q, LEGS_H, CALVES, ABS]),
      day('ul-u2', 3, tr("Верх: похила, верхній блок, ізоляція"), [CHEST_UP, BACK_W, MID_DELT, REAR, BICEPS, TRICEPS]),
      day('ul-l2', 4, tr("Низ: тяга, сідниці, задня поверхня"), [LEGS_H, GLUTES, CALVES, ABS]),
    ],
  },
  {
    id: 'ppl',
    name: tr("Жим / тяга / ноги"),
    tagline: tr("3 дні: штовхаючі, тягнучі, ноги"),
    about: tr("Класичний поділ за рухом. День жимів (груди, плечі, трицепс), день тяг (спина, задня дельта, біцепс) і день ніг. Можна крутити двічі на тиждень."),
    days: [
      day('ppl-push', 1, tr("Жим: груди, плечі, трицепс"), [CHEST, CHEST_UP, SH_PRESS, MID_DELT, TRICEPS]),
      day('ppl-pull', 2, tr("Тяга: спина, задня дельта, біцепс"), [BACK_W, BACK_T, REAR, TRAPS, BICEPS]),
      day('ppl-legs', 3, tr("Ноги: квадрицепс, задня поверхня, ікри"), [LEGS_Q, LEGS_H, GLUTES, CALVES, ABS]),
    ],
  },
  {
    id: 'bro',
    name: tr("Класичний спліт"),
    tagline: tr("5 днів: одна група м’язів на день"),
    about: tr("Кожен день присвячений одній групі. Великий об’єм на м’яз за тренування, але кожен м’яз раз на тиждень. Для тих, хто ходить 5 разів."),
    days: [
      day('bro-chest', 1, tr("Груди"), [CHEST, CHEST_UP, CHEST_ISO]),
      day('bro-back', 2, tr("Спина"), [BACK_W, BACK_T, TRAPS]),
      day('bro-legs', 3, tr("Ноги"), [LEGS_Q, LEGS_H, GLUTES, CALVES]),
      day('bro-sh', 4, tr("Плечі"), [SH_PRESS, MID_DELT, REAR]),
      day('bro-arms', 5, tr("Руки і прес"), [BICEPS, TRICEPS, ABS]),
    ],
  },
];

registerCatalogDays(programs.filter((p) => p.id !== 'antag').flatMap((p) => p.days));

/** Яка з готових програм зараз обрана (за id днів); null — своя, складена з нуля або тренером */
export function programOf(days: DayTemplate[]): Program | null {
  return programs.find((p) => days.length > 0 && days.every((d) => p.days.some((x) => x.id === d.id))) ?? null;
}
