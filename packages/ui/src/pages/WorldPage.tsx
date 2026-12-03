import * as React from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import styled from 'styled-components';
import { FogOfWar } from '../components/FogOfWar';
import { Loader } from '../components/Loader';
import { Content } from '../components/Content';
import { HeardLine, MessageLog } from '../components/MessageLog';
import { World } from '../components/World';
import { Connection, useConnection } from '../lib/connection';
import { useAuthenticator } from '../lib/hooks/useAuthenticator';
import { GeoCoordinates, NogEvent, SpeechMode } from '@newordergame/common';
import logger from '../lib/utils/logger';

export const WorldPage = () => {
  logger.info('World Page');
  const connection = useConnection();
  const [loading, setLoading] = useState<boolean>(true);
  const [windowWidth, setWindowWidth] = useState(window.innerWidth);
  const [windowHeight, setWindowHeight] = useState(window.innerHeight);
  const [firstCoordinates, setFirstCoordinates] =
    useState<GeoCoordinates | null>(null);

  const speech = useSpeech(connection);

  useInitWorldPage(connection, setFirstCoordinates, setLoading);
  useResize(setWindowWidth, setWindowHeight);

  return !loading && firstCoordinates ? (
    <>
      <World firstCoordinates={firstCoordinates} />
      <Character src="/character.png" />
      <FogOfWar width={windowWidth} height={windowHeight} />
      <MessageLog
        lines={speech.lines}
        overhead={speech.overhead}
        onSpeak={speech.speak}
        street
      />
    </>
  ) : (
    <Content>
      <Loader />
    </Content>
  );
};

const useSpeech = (connection: Connection) => {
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

  return { lines, overhead, speak };
};

const useInitWorldPage = (
  connection: Connection,
  setFirstCoordinates: (coordinstes: GeoCoordinates | null) => void,
  setLoading: (loading: boolean) => void
) => {
  useEffect(() => {
    logger.info('World Page init');

    connection.gameSocket.emit(NogEvent.INIT_WORLD_PAGE);

    connection.gameSocket.on(NogEvent.INIT_WORLD_PAGE, ({ coordinates }) => {
      setFirstCoordinates(coordinates);
      setLoading(false);
    });

    return () => {
      logger.info('World Page destroy');
      connection.gameSocket.off(NogEvent.INIT_WORLD_PAGE);
    };
  }, [connection]);
};

const useResize = (
  setWindowWidth: (width: number) => void,
  setWindowHeight: (height: number) => void
) => {
  const handleResize = useCallback(() => {
    setWindowWidth(window.innerWidth);
    setWindowHeight(window.innerHeight);
  }, []);

  useEffect(() => {
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, [handleResize]);
};

const Character = styled.img`
  position: fixed;
  width: 43px;
  height: 43px;
  top: 50%;
  left: 50%;
  margin-top: -21.5px;
  margin-left: -21.5px;
  z-index: 500;
  pointer-events: none;
  user-select: none;
`;
