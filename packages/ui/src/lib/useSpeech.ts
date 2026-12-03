import { useCallback, useEffect, useRef, useState } from 'react';
import { NogEvent, SpeechMode } from '@newordergame/common';
import { HeardLine } from '../components/MessageLog';
import { Connection } from './connection';
import { useAuthenticator } from './hooks/useAuthenticator';
import { speechHoldMs } from './speech-hold';

export type EncounterSpeechLine = {
  speakerId: string;
  speakerName: string;
  mode: SpeechMode;
  text: string;
};

export const useSpeech = (connection: Connection) => {
  const { user } = useAuthenticator();
  const [lines, setLines] = useState<HeardLine[]>([]);
  const [overhead, setOverhead] = useState<HeardLine | null>(null);
  const [spoken, setSpoken] = useState<HeardLine[]>([]);
  const nextId = useRef(1);
  const timers = useRef(new Map<string, number>());
  const mine = user?.getUsername();

  useEffect(() => {
    const onSpeech = (event: {
      speakerId: string;
      speakerName: string;
      mode: SpeechMode;
      text: string;
      delivery: HeardLine['delivery'];
      encounterId?: string;
      buildingId?: number;
      street?: boolean;
    }) => {
      const line: HeardLine = {
        id: nextId.current,
        ...event,
        mine: event.speakerId === mine
      };
      nextId.current += 1;
      setLines((current) => [...current, line].slice(-40));
      setSpoken((current) => [
        ...current.filter((said) => said.speakerId !== line.speakerId),
        line
      ]);
      const previous = timers.current.get(line.speakerId);
      if (previous) {
        window.clearTimeout(previous);
      }
      const timer = window.setTimeout(() => {
        setSpoken((current) =>
          current.filter((said) => said.speakerId !== line.speakerId)
        );
        timers.current.delete(line.speakerId);
      }, speechHoldMs(line.text));
      timers.current.set(line.speakerId, timer);
      if (line.mine) {
        setOverhead(line);
      }
    };

    connection.gameSocket.on(NogEvent.SPEECH, onSpeech);
    const pending = timers.current;
    return () => {
      connection.gameSocket.off(NogEvent.SPEECH, onSpeech);
      pending.forEach((timer) => window.clearTimeout(timer));
      pending.clear();
    };
  }, [connection.gameSocket, mine]);

  const speak = (mode: SpeechMode, text: string) => {
    connection.gameSocket.emit(NogEvent.SPEAK, { mode, text });
  };

  const restore = useCallback(
    (incoming: EncounterSpeechLine[]) => {
      setLines((current) => {
        const history = incoming.map((event) => {
          const line: HeardLine = {
            id: nextId.current,
            speakerId: event.speakerId,
            speakerName: event.speakerName,
            mode: event.mode,
            text: event.text,
            delivery: 'clear',
            mine: event.speakerId === mine
          };
          nextId.current += 1;
          return line;
        });
        const carried = current.filter(
          (line) =>
            !history.some(
              (saved) =>
                saved.speakerId === line.speakerId &&
                saved.mode === line.mode &&
                saved.text === line.text
            )
        );
        return [...history, ...carried].slice(-40);
      });
    },
    [mine]
  );

  return { lines, overhead, spoken, speak, restore };
};
