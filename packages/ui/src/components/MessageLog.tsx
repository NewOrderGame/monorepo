import * as React from 'react';
import { FormEvent, KeyboardEvent, useEffect, useState } from 'react';
import styled from 'styled-components';
import type { SpeechMode } from '@newordergame/common';
import { speechHoldMs } from '../lib/speech-hold';

// The world decides who hears. This box only asks, then draws the answer.

const MODE_LABEL: Record<SpeechMode, string> = {
  whisper: 'Whisper',
  talk: 'Say',
  shout: 'Shout'
};

const SHORTCUT: Record<SpeechMode, string> = {
  whisper: 'Alt+Enter',
  talk: 'Enter',
  shout: 'Shift+Enter'
};

const SAID: Record<SpeechMode, string> = {
  whisper: 'You whisper',
  talk: 'You say',
  shout: 'You shout'
};

export type HeardLine = {
  id: number;
  speakerId: string;
  speakerName: string;
  mode: SpeechMode;
  text: string;
  delivery: 'clear' | 'muffled';
  mine: boolean;
  encounterId?: string;
  buildingId?: number;
  street?: boolean;
};

export const MessageLog = ({
  lines,
  overhead,
  onSpeak,
  street = false
}: {
  lines: HeardLine[];
  overhead: HeardLine | null;
  onSpeak: (mode: SpeechMode, text: string) => void;
  street?: boolean;
}) => {
  const [draft, setDraft] = useState('');
  const [above, setAbove] = useState<HeardLine | null>(null);
  const scroll = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    const log = scroll.current;
    if (log) {
      log.scrollTop = log.scrollHeight;
    }
  }, [lines]);

  useEffect(() => {
    setAbove(overhead);
    if (!overhead) {
      return;
    }
    const timer = window.setTimeout(
      () => setAbove(null),
      speechHoldMs(overhead.text)
    );
    return () => window.clearTimeout(timer);
  }, [overhead]);

  const send = (mode: SpeechMode) => {
    const text = draft.trim();
    if (!text) {
      return;
    }
    onSpeak(mode, text);
    setDraft('');
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter') {
      return;
    }
    if (event.shiftKey) {
      event.preventDefault();
      send('shout');
    } else if (event.altKey) {
      event.preventDefault();
      if (!street) {
        send('whisper');
      }
    }
  };

  const say = (event: FormEvent) => {
    event.preventDefault();
    send(street ? 'shout' : 'talk');
  };

  return (
    <>
      {above && (
        <Overhead $mode={above.mode} data-mode={above.mode}>
          {above.text}
        </Overhead>
      )}
      <Panel>
        <Lines ref={scroll} aria-live="polite" aria-label="Log">
          {lines.map((line) => (
            <Line key={line.id} $mode={line.mode}>
              {written(line)}
            </Line>
          ))}
        </Lines>
        <Composer onSubmit={say}>
          <Modes>
            <Mode
              type="button"
              $mode="whisper"
              title={
                street ? 'Only in an encounter or a building' : SHORTCUT.whisper
              }
              disabled={street}
              onClick={() => send('whisper')}
            >
              {MODE_LABEL.whisper}
            </Mode>
            <Mode
              type="button"
              $mode="talk"
              title={
                street ? 'Only in an encounter or a building' : SHORTCUT.talk
              }
              disabled={street}
              onClick={() => send('talk')}
            >
              {MODE_LABEL.talk}
            </Mode>
            <Mode
              type="button"
              $mode="shout"
              title={SHORTCUT.shout}
              onClick={() => send('shout')}
            >
              {MODE_LABEL.shout}
            </Mode>
          </Modes>
          <Entry
            aria-label="Line"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={onKeyDown}
            placeholder={street ? 'Shout something' : 'Say something'}
          />
        </Composer>
      </Panel>
    </>
  );
};

const written = (line: HeardLine): string => {
  const muffled = line.delivery === 'muffled' ? ', muffled' : '';
  if (line.mine) {
    return `${SAID[line.mode]}: ${line.text}`;
  }
  if (line.encounterId && line.mode === 'shout') {
    return `${line.speakerName} shouts from the encounter: ${line.text}`;
  }
  if (line.buildingId && line.mode === 'shout') {
    return `${line.speakerName} shouts from the building: ${line.text}`;
  }
  if (line.street && line.mode === 'shout') {
    return `${line.speakerName} shouts from the street: ${line.text}`;
  }
  const verb = { whisper: 'whispers', talk: 'says', shout: 'shouts' }[
    line.mode
  ];
  return `${line.speakerName} ${verb}${muffled}: ${line.text}`;
};

const Overhead = styled.p<{ $mode: SpeechMode }>`
  position: fixed;
  z-index: 1200;
  left: 50%;
  top: calc(50% - 32px);
  transform: translate(-50%, -100%);
  max-width: 16rem;
  margin: 0;
  text-align: center;
  pointer-events: none;
  font-family: 'Courier New', ui-monospace, monospace;
  font-size: 14px;
  color: ${(props) => (props.$mode === 'shout' ? '#e10600' : '#f4f1d8')};
  font-weight: ${(props) => (props.$mode === 'shout' ? 700 : 400)};
  opacity: ${(props) => (props.$mode === 'whisper' ? 0.35 : 1)};
`;

const Panel = styled.section`
  position: fixed;
  z-index: 1100;
  left: 0;
  right: 0;
  bottom: 0;
  height: 9.5rem;
  display: flex;
  flex-direction: column;
  background: #14160f;
  color: #d6d3a3;
  border-top: 2px solid #8a8f55;
  font-family: 'Courier New', ui-monospace, monospace;
  font-size: 14px;
`;

const Lines = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 8px 12px 0;
`;

const Line = styled.p<{ $mode: SpeechMode }>`
  margin: 0 0 4px;
  color: ${(props) =>
    props.$mode === 'whisper'
      ? '#8d8a68'
      : props.$mode === 'shout'
      ? '#f0e6a8'
      : '#d6d3a3'};
`;

const Composer = styled.form`
  display: flex;
  gap: 8px;
  padding: 8px;
`;

const Modes = styled.div`
  display: flex;
  gap: 4px;
`;

const Mode = styled.button<{ $mode: SpeechMode }>`
  background: #3d4220;
  color: ${(props) => (props.$mode === 'shout' ? '#e10600' : '#d6d3a3')};
  border: 1px solid #8a8f55;
  font: inherit;
  font-weight: ${(props) => (props.$mode === 'shout' ? 700 : 400)};
  opacity: ${(props) => (props.$mode === 'whisper' ? 0.55 : 1)};
  padding: 4px 8px;
  cursor: pointer;

  &:disabled {
    opacity: 0.35;
    cursor: default;
  }
`;

const Entry = styled.input`
  flex: 1;
  background: #0c0e09;
  color: #d6d3a3;
  border: 1px solid #8a8f55;
  font: inherit;
  padding: 4px 8px;
`;
