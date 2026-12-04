// The narrator phrases a moment the laws already ruled on.
// It does not choose the outcome and it does not call a model.

export type NoticeKind =
  | 'street'
  | 'building'
  | 'tram'
  | 'fence'
  | 'wall'
  | 'person'
  | 'meeting';

export type Side = 'ahead' | 'right' | 'behind' | 'left';

export type PerceivedFact = {
  id: string;
  name: string;
  kind: NoticeKind;
  distanceM: number;
  side?: Side;
};

export type BodyNote = {
  part: string;
  condition: string;
};

export type HeldItem = {
  id: string;
  name: string;
  where?: 'hand' | 'belt';
};

export type NarrationPlace = 'street' | 'building' | 'meeting';

export type NarrationScene = {
  place: NarrationPlace;
  perceived: PerceivedFact[];
  body?: BodyNote[];
  held?: HeldItem[];
  weather?: string;
  timeOfDay?: string;
  ground?: string;
};

export type IntentAction = 'look' | 'say' | 'attack' | 'unsupported';

export type Intent = {
  action: IntentAction;
  targetId?: string;
  text?: string;
};

export type Refusal =
  | 'no-such-action'
  | 'target-unseen'
  | 'not-a-body'
  | 'no-combat-law';

export type UtteranceRuling = {
  outcome: 'allow' | 'refuse';
  action: IntentAction;
  targetId?: string;
  reason: 'look' | 'speech' | 'attack' | Refusal;
};

export type NarrationMoment = {
  scene: NarrationScene;
  ruling: UtteranceRuling;
  attempt?: string;
};

export const NARRATION_INSTRUCTIONS = [
  'Ти оповідач пригодницької гри. Напиши короткий уривок художньої прози українською, від другої особи, у теперішньому часі. Тримайся точки зору персонажа: читач бачить і чує те, що доступно йому в цю мить.',
  'Стиль — стримана сучасна проза. Чергуй короткі й довші речення. Вибери дві-три конкретні деталі зі знімка. Почни з найпомітнішого відчуття або спостереження.',
  'Перетворюй показники на відчуття лише коли вони є у знімку. Порожнє тіло, порожні руки й порожня погода — не згадуй їх. Залиш числові показники для інтерфейсу.',
  'Поле perceived — це факти: id, ім’я, вид, відстань і бік, якщо бік передано. Не виводь вигляд, стан чи взаємне розташування з самої назви. Не кажи «праворуч» чи «попереду», якщо бік не передано. Називай місце на ім’я, якщо ім’я є.',
  'Не вигадуй намірів, реплік чи дій інших персонажів. Не ухвалюй рішень за гравця і не змінюй стан світу. Якщо outcome є refuse, світ лишається на місці, а уривок лише проживає відмову.',
  'Поверни лише 1–2 абзаци художнього тексту, 70–110 слів.'
].join('\n\n');

// Heading and bearing are degrees clockwise from north.
export const sideOf = (heading: number, bearing: number): Side => {
  const turn = (((bearing - heading) % 360) + 360) % 360;
  if (turn < 45 || turn >= 315) {
    return 'ahead';
  }
  if (turn < 135) {
    return 'right';
  }
  if (turn < 225) {
    return 'behind';
  }
  return 'left';
};

const notice = (fact: PerceivedFact) => {
  const row: {
    id: string;
    name: string;
    kind: NoticeKind;
    distanceM: number;
    side?: Side;
  } = {
    id: fact.id,
    name: fact.name,
    kind: fact.kind,
    distanceM: fact.distanceM
  };
  if (fact.side) {
    row.side = fact.side;
  }
  return row;
};

// Only fields the laws actually have. An empty body must not reach the prompt.
export const narrationBrief = (moment: NarrationMoment) => {
  const brief: {
    place: NarrationPlace;
    outcome: UtteranceRuling['outcome'];
    action: IntentAction;
    perceived: ReturnType<typeof notice>[];
    attempt?: string;
    targetId?: string;
    body?: BodyNote[];
    held?: HeldItem[];
    weather?: string;
    timeOfDay?: string;
    ground?: string;
  } = {
    place: moment.scene.place,
    outcome: moment.ruling.outcome,
    action: moment.ruling.action,
    perceived: moment.scene.perceived.map(notice)
  };
  if (moment.attempt) {
    brief.attempt = moment.attempt;
  }
  if (moment.ruling.targetId) {
    brief.targetId = moment.ruling.targetId;
  }
  if (moment.scene.body?.length) {
    brief.body = moment.scene.body;
  }
  if (moment.scene.held?.length) {
    brief.held = moment.scene.held;
  }
  if (moment.scene.weather) {
    brief.weather = moment.scene.weather;
  }
  if (moment.scene.timeOfDay) {
    brief.timeOfDay = moment.scene.timeOfDay;
  }
  if (moment.scene.ground) {
    brief.ground = moment.scene.ground;
  }
  return brief;
};

export const narrationRequest = (moment: NarrationMoment) => {
  return {
    instructions: NARRATION_INSTRUCTIONS,
    brief: narrationBrief(moment)
  };
};

// Combat is not a law yet. Passing combat: true is how a later law opens the gate.
export const resolveUtterance = (
  intent: Intent,
  scene: NarrationScene,
  options?: { combat?: boolean }
): UtteranceRuling => {
  if (intent.action === 'look') {
    return { outcome: 'allow', action: 'look', reason: 'look' };
  }
  if (intent.action === 'say') {
    return { outcome: 'allow', action: 'say', reason: 'speech' };
  }
  if (intent.action === 'attack') {
    const target = scene.perceived.find((fact) => fact.id === intent.targetId);
    if (!target) {
      return {
        outcome: 'refuse',
        action: 'attack',
        targetId: intent.targetId,
        reason: 'target-unseen'
      };
    }
    if (target.kind !== 'person') {
      return {
        outcome: 'refuse',
        action: 'attack',
        targetId: intent.targetId,
        reason: 'not-a-body'
      };
    }
    if (!options?.combat) {
      return {
        outcome: 'refuse',
        action: 'attack',
        targetId: intent.targetId,
        reason: 'no-combat-law'
      };
    }
    return {
      outcome: 'allow',
      action: 'attack',
      targetId: intent.targetId,
      reason: 'attack'
    };
  }
  return {
    outcome: 'refuse',
    action: 'unsupported',
    reason: 'no-such-action'
  };
};
