import { useEffect, useRef, useState } from 'react';
import { NogEvent, SpeechMode } from '@newordergame/common';
import { HeardLine } from '../components/MessageLog';
import { Connection } from './connection';
import { useAuthenticator } from './hooks/useAuthenticator';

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
  const nextId = useRef(1);
  const mine = user?.getUsername();

  useEffect(() => {
    const onSpeech = (event: {
      speakerId: string;
      speakerName: string;
      mode: SpeechMode;
      text: string;
      delivery: HeardLine['delivery'];
      encounterId?: string;
    }) => {
      const line: HeardLine = {
        id: nextId.current,
        ...event,
        mine: event.speakerId === mine
      };
      nextId.current += 1;
      setLines((current) => [...current, line].slice(-40));
      if (line.mine) {
        setOverhead(line);
      }
    };

    connection.gameSocket.on(NogEvent.SPEECH, onSpeech);
    return () => {
      connection.gameSocket.off(NogEvent.SPEECH, onSpeech);
    };
  }, [connection.gameSocket, mine]);

  const speak = (mode: SpeechMode, text: string) => {
    connection.gameSocket.emit(NogEvent.SPEAK, { mode, text });
  };

  const restore = (incoming: EncounterSpeechLine[]) => {
    setLines(
      incoming.map((event) => {
        const line: HeardLine = {
          id: nextId.current,
          speakerName: event.speakerName,
          mode: event.mode,
          text: event.text,
          delivery: 'clear',
          mine: event.speakerId === mine
        };
        nextId.current += 1;
        return line;
      })
    );
  };

  return { lines, overhead, speak, restore };
};
