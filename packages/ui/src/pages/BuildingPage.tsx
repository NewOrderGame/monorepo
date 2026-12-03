import * as React from 'react';
import { useEffect, useState } from 'react';
import styled from 'styled-components';
import { AxialHex, NogEvent, RoomSight } from '@newordergame/common';
import { Content } from '../components/Content';
import { Loader } from '../components/Loader';
import { RoomView } from '../components/RoomView';
import { Connection, useConnection } from '../lib/connection';

export const BuildingPage = () => {
  const connection = useConnection();
  const inside = useBuilding(connection);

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
        onLeave={leave}
        onStep={(cell) => {
          connection.gameSocket.emit(NogEvent.STEP_BUILDING, cell);
        }}
      />
    </Shell>
  );
};

const useBuilding = (connection: Connection) => {
  const [ready, setReady] = useState(false);
  const [room, setRoom] = useState<RoomSight | null>(null);
  const [cell, setCell] = useState<AxialHex | null>(null);

  useEffect(() => {
    const onInit = (payload: {
      room: RoomSight | null;
      cell: AxialHex | null;
    }) => {
      setRoom(payload.room);
      setCell(payload.cell);
      setReady(true);
    };
    const onStep = (payload: { cell: AxialHex | null }) => {
      if (payload.cell) {
        setCell(payload.cell);
      }
    };
    connection.gameSocket.emit(NogEvent.INIT_BUILDING_PAGE);
    connection.gameSocket.on(NogEvent.INIT_BUILDING_PAGE, onInit);
    connection.gameSocket.on(NogEvent.STEP_BUILDING_COMMIT, onStep);
    return () => {
      connection.gameSocket.off(NogEvent.INIT_BUILDING_PAGE, onInit);
      connection.gameSocket.off(NogEvent.STEP_BUILDING_COMMIT, onStep);
    };
  }, [connection]);

  return { ready, room, cell };
};

const Shell = styled.div`
  position: fixed;
  inset: 0;
  background: #14160f;
`;

const Note = styled.p`
  margin: 0 0 12px;
`;
