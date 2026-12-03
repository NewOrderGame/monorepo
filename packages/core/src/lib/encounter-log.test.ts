import {
  clearEncounterSpeech,
  readEncounterSpeech,
  rememberEncounterSpeech
} from './encounter-log';

describe('encounter speech log', () => {
  beforeEach(() => {
    clearEncounterSpeech();
  });

  it('keeps what was said in that meeting', () => {
    rememberEncounterSpeech('meet', {
      speakerId: 'a',
      speakerName: 'raptorok',
      mode: 'talk',
      text: 'hey'
    });

    expect(readEncounterSpeech('meet')).toEqual([
      {
        speakerId: 'a',
        speakerName: 'raptorok',
        mode: 'talk',
        text: 'hey'
      }
    ]);
    expect(readEncounterSpeech('other')).toEqual([]);
  });

  it('keeps the latest forty lines', () => {
    for (let index = 0; index < 41; index += 1) {
      rememberEncounterSpeech('meet', {
        speakerId: 'a',
        speakerName: 'raptorok',
        mode: 'talk',
        text: String(index)
      });
    }

    const lines = readEncounterSpeech('meet');
    expect(lines).toHaveLength(40);
    expect(lines[0].text).toBe('1');
    expect(lines[39].text).toBe('40');
  });
});
