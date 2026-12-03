import * as React from 'react';
import { useEffect, useRef, useState } from 'react';
import styled from 'styled-components';
import {
  AxialHex,
  NogEvent,
  RoomSight,
  standsBesideDoor
} from '@newordergame/common';
import { Content } from '../components/Content';
import { Loader } from '../components/Loader';
import { MessageLog } from '../components/MessageLog';
import { RoomView } from '../components/RoomView';
import { useAuthenticator } from '../lib/hooks/useAuthenticator';
import { Connection, useConnection } from '../lib/connection';
import { EncounterSpeechLine, useSpeech } from '../lib/useSpeech';

export const BuildingPage = () => {
  const connection = useConnection();
  const authenticator = useAuthenticator();
  const speech = useSpeech(connection);
  const inside = useBuilding(connection, speech.restore);
  const self = authenticator.user?.getUsername();

  const leave = () => {
    connection.gameSocket.emit(NogEvent.EXIT_BUILDING);
  };

  if (!inside.ready) {
    return (
      <Content>
        <Loader />
      </Content>
    );
  }

  if (!inside.room) {
    return (
      <Content>
        <Note>You cannot see this room right now.</Note>
        <button type="button" onClick={leave}>
          Leave
        </button>
      </Content>
    );
  }

  return (
    <Shell>
      <RoomView
        room={inside.room}
        stand={inside.cell}
        follow
        others={inside.people.filter((person) => person.characterId !== self)}
        selfId={self}
        spoken={speech.spoken}
        onLeave={leave}
        canLeave={standsBesideDoor(inside.cell, inside.room.door)}
        onStep={(cell) => {
          connection.gameSocket.emit(NogEvent.STEP_BUILDING, cell);
        }}
      />
      <MessageLog lines={speech.lines} overhead={null} onSpeak={speech.speak} />
    </Shell>
  );
};

type IndoorPerson = {
  characterId: string;
  nickname: string;
  cell: AxialHex;
};

const useBuilding = (
  connection: Connection,
  restoreLines: (lines: EncounterSpeechLine[]) => void
) => {
  const [ready, setReady] = useState(false);
  const [room, setRoom] = useState<RoomSight | null>(null);
  const [cell, setCell] = useState<AxialHex | null>(null);
  const [people, setPeople] = useState<IndoorPerson[]>([]);
  const restoreRef = useRef(restoreLines);
  restoreRef.current = restoreLines;

  useEffect(() => {
    const onInit = (payload: {
      room: RoomSight | null;
      cell: AxialHex | null;
      people?: IndoorPerson[];
      lines?: EncounterSpeechLine[];
    }) => {
      setRoom(payload.room);
      setCell(payload.cell);
      setPeople(payload.people ?? []);
      if (Array.isArray(payload.lines)) {
        restoreRef.current(payload.lines);
      }
      setReady(true);
    };
    const onStep = (payload: { cell: AxialHex | null }) => {
      if (payload.cell) {
        setCell(payload.cell);
      }
    };
    const onPeople = (payload: { people?: IndoorPerson[] }) => {
      setPeople(payload.people ?? []);
    };
    connection.gameSocket.emit(NogEvent.INIT_BUILDING_PAGE);
    connection.gameSocket.on(NogEvent.INIT_BUILDING_PAGE, onInit);
    connection.gameSocket.on(NogEvent.STEP_BUILDING_COMMIT, onStep);
    connection.gameSocket.on(NogEvent.BUILDING_PRESENCE, onPeople);
    return () => {
      connection.gameSocket.off(NogEvent.INIT_BUILDING_PAGE, onInit);
      connection.gameSocket.off(NogEvent.STEP_BUILDING_COMMIT, onStep);
      connection.gameSocket.off(NogEvent.BUILDING_PRESENCE, onPeople);
    };
  }, [connection]);

  return { ready, room, cell, people };
};

const Shell = styled.div`
  position: fixed;
  inset: 0;
  background: #14160f;
`;

const Note = styled.p`
  margin: 0 0 12px;
`;
