import * as React from 'react';
import { useCallback, useEffect, useState } from 'react';
import styled from 'styled-components';
import { FogOfWar } from '../components/FogOfWar';
import { Loader } from '../components/Loader';
import { Content } from '../components/Content';
import { MessageLog } from '../components/MessageLog';
import { World } from '../components/World';
import { Connection, useConnection } from '../lib/connection';
import { useSpeech } from '../lib/useSpeech';
import { GeoCoordinates, NogEvent, RoomSight } from '@newordergame/common';
import { RoomView } from '../components/RoomView';
import { StreetView } from '../components/StreetView';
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
  const looked = useLookAround(connection);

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
      {looked.room ? (
        <RoomView
          room={looked.room}
          onLeave={looked.clear}
          onEnter={() => {
            const buildingId = looked.room?.buildingId;
            looked.clear();
            if (typeof buildingId === 'number') {
              connection.gameSocket.emit(NogEvent.ENTER_BUILDING, buildingId);
            }
          }}
        />
      ) : null}
      {looked.street ? (
        <StreetView lines={looked.street} onLeave={looked.clear} />
      ) : null}
      {looked.note ? <Miss>{looked.note}</Miss> : null}
    </>
  ) : (
    <Content>
      <Loader />
    </Content>
  );
};

const useLookAround = (connection: Connection) => {
  const [room, setRoom] = useState<RoomSight | null>(null);
  const [street, setStreet] = useState<string[] | null>(null);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    const onLook = (payload: {
      room: RoomSight | null;
      street?: string[] | null;
    }) => {
      if (payload.room) {
        setRoom(payload.room);
        setStreet(null);
        setNote(null);
        return;
      }
      setRoom(null);
      if (payload.street) {
        setStreet(payload.street);
        setNote(null);
        return;
      }
      setStreet(null);
      setNote('You cannot look around right now.');
    };
    const onEnterFailed = (payload: { room?: RoomSight | null }) => {
      if (payload?.room) {
        return;
      }
      setNote('You cannot enter from here.');
    };
    connection.gameSocket.on(NogEvent.LOOK_AROUND_COMMIT, onLook);
    connection.gameSocket.on(NogEvent.ENTER_BUILDING_COMMIT, onEnterFailed);
    return () => {
      connection.gameSocket.off(NogEvent.LOOK_AROUND_COMMIT, onLook);
      connection.gameSocket.off(NogEvent.ENTER_BUILDING_COMMIT, onEnterFailed);
    };
  }, [connection]);

  return {
    room,
    street,
    note,
    clear: () => {
      setRoom(null);
      setStreet(null);
      setNote(null);
    }
  };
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

const Miss = styled.p`
  position: fixed;
  z-index: 1001;
  left: 50%;
  top: 0.5rem;
  transform: translateX(-50%);
  margin: 0;
  padding: 8px 12px;
  background: #14160f;
  color: #d6d3a3;
  border: 2px solid #8a8f55;
  font-family: 'Courier New', ui-monospace, monospace;
`;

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
