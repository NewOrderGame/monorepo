import * as React from 'react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import styled from 'styled-components';
import {
  CellElement,
  Hexagon,
  RoomCell,
  RoomSight,
  SpeechMode
} from '@newordergame/common';

const HEX = 18;
// Centers are HEX apart up and down, and (HEX, HEX / 2) on the four diagonals.
// That lattice is not a regular hexagon, so the cell is its Voronoi shape:
// 5/4 HEX wide, HEX tall, flats from 20% to 80% of the box.
const HEX_HEIGHT = HEX;
const HEX_WIDTH = (HEX * 5) / 4;
const FRAME_INSET_X = 32;
const FRAME_INSET_Y = 192;
const FRAME_BORDER = 4;
const BOARD_MARGIN = 16;

export const fitRoomScale = (
  boardWidth: number,
  boardHeight: number,
  viewportWidth: number,
  viewportHeight: number,
  barHeight: number
) => {
  const availW = Math.max(
    1,
    viewportWidth - FRAME_INSET_X - FRAME_BORDER - BOARD_MARGIN
  );
  const availH = Math.max(
    1,
    viewportHeight - FRAME_INSET_Y - FRAME_BORDER - BOARD_MARGIN - barHeight
  );
  if (boardWidth <= 0 || boardHeight <= 0) {
    return 1;
  }
  return Math.min(1, availW / boardWidth, availH / boardHeight);
};

const passable = (element: RoomCell['element']) => {
  return element === CellElement.FLOOR || element === CellElement.GATEWAY;
};

// Same axial placement the old location site used for its hex sprites.
const placeHex = (cell: { x: number; y: number }, maxY: number) => {
  return {
    left: (maxY - cell.y + cell.x) * HEX,
    top: ((cell.x + cell.y) * HEX) / 2
  };
};

export const followOffset = (
  cell: { x: number; y: number },
  here: { x: number; y: number },
  maxY: number,
  viewWidth: number,
  viewHeight: number
) => {
  const origin = placeHex(here, maxY);
  const spot = placeHex(cell, maxY);
  return {
    left: viewWidth / 2 - HEX_WIDTH / 2 + (spot.left - origin.left),
    top: viewHeight / 2 - HEX_HEIGHT / 2 + (spot.top - origin.top)
  };
};

export const RoomView = ({
  room,
  onLeave,
  onEnter,
  onStep,
  stand,
  follow = false,
  others = [],
  selfId,
  spoken = [],
  canLeave = true
}: {
  room: RoomSight;
  onLeave: () => void;
  onEnter?: () => void;
  onStep?: (cell: { x: number; y: number }) => void;
  stand?: { x: number; y: number } | null;
  follow?: boolean;
  selfId?: string;
  others?: {
    characterId: string;
    nickname: string;
    cell: { x: number; y: number };
  }[];
  spoken?: {
    speakerId: string;
    speakerName?: string;
    mode: SpeechMode;
    text: string;
    street?: boolean;
  }[];
  canLeave?: boolean;
}) => {
  const [here, setHere] = useState(stand ?? room.door);
  const standX = stand?.x;
  const standY = stand?.y;

  useEffect(() => {
    if (standX == null || standY == null) {
      return;
    }
    setHere({ x: standX, y: standY });
  }, [standX, standY]);

  const step = (cell: RoomCell) => {
    if (!here || !passable(cell.element)) {
      return;
    }
    if (here.x === cell.x && here.y === cell.y) {
      return;
    }
    if (follow && onStep) {
      onStep({ x: cell.x, y: cell.y });
      return;
    }
    if (Hexagon.axialDistance(here, cell) !== 1) {
      return;
    }
    setHere({ x: cell.x, y: cell.y });
  };

  const maxY = room.height - 1;
  const placed = room.cells.map((cell) => ({
    cell,
    ...placeHex(cell, maxY)
  }));
  const boardWidth =
    Math.max(...placed.map((item) => item.left), 0) + HEX_WIDTH;
  const boardHeight =
    Math.max(...placed.map((item) => item.top), 0) + HEX_HEIGHT;
  const barRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [view, setView] = useState({ width: 0, height: 0 });

  useLayoutEffect(() => {
    if (follow) {
      const measure = () => {
        const rect = boardRef.current?.getBoundingClientRect();
        if (!rect) {
          return;
        }
        setView({ width: rect.width, height: rect.height });
      };
      measure();
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const fit = () => {
      setScale(
        fitRoomScale(
          boardWidth,
          boardHeight,
          window.innerWidth,
          window.innerHeight,
          barRef.current?.offsetHeight ?? 0
        )
      );
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [boardWidth, boardHeight, follow]);

  const shown = follow
    ? placed.filter(({ cell }) => {
        if (!here || view.width === 0) {
          return false;
        }
        const spot = followOffset(cell, here, maxY, view.width, view.height);
        return (
          spot.left > -HEX_WIDTH * 2 &&
          spot.left < view.width + HEX_WIDTH &&
          spot.top > -HEX_HEIGHT * 2 &&
          spot.top < view.height + HEX_HEIGHT
        );
      })
    : placed;

  return (
    <Frame $follow={follow}>
      <Bar ref={barRef}>
        <Title>Inside</Title>
        {spoken
          .filter(
            (line) =>
              line.speakerId !== selfId &&
              !others.some((person) => person.characterId === line.speakerId)
          )
          .map((line) => (
            <FromStreet key={line.speakerId} $mode={line.mode}>
              {line.street
                ? `${line.speakerName ?? 'Someone'} shouts from the street: ${
                    line.text
                  }`
                : line.text}
            </FromStreet>
          ))}
        <Actions>
          {onEnter ? (
            <button type="button" onClick={onEnter}>
              Enter
            </button>
          ) : null}
          {canLeave ? (
            <button type="button" onClick={onLeave}>
              Leave
            </button>
          ) : null}
        </Actions>
      </Bar>
      <Board
        ref={boardRef}
        $follow={follow}
        style={
          follow
            ? undefined
            : {
                width: Math.ceil(boardWidth * scale),
                height: Math.ceil(boardHeight * scale)
              }
        }
      >
        <Grid
          $follow={follow}
          style={
            follow
              ? undefined
              : {
                  width: boardWidth,
                  height: boardHeight,
                  transform: `scale(${scale})`
                }
          }
        >
          {shown.map(({ cell, left, top }) => {
            const you = here?.x === cell.x && here?.y === cell.y;
            const said = spoken.filter((line) => {
              if (you && line.speakerId === selfId) {
                return true;
              }
              return others.some(
                (person) =>
                  person.characterId === line.speakerId &&
                  person.cell.x === cell.x &&
                  person.cell.y === cell.y
              );
            });
            const spot =
              follow && here
                ? followOffset(cell, here, maxY, view.width, view.height)
                : { left, top };
            return (
              <Slot key={`${cell.x},${cell.y}`} style={spot}>
                <Cell
                  type="button"
                  $element={cell.element}
                  aria-label={`${cell.element} ${cell.x} ${cell.y}`}
                  onClick={() => step(cell)}
                >
                  {you ? <You /> : null}
                  {others
                    .filter(
                      (person) =>
                        person.cell.x === cell.x && person.cell.y === cell.y
                    )
                    .map((person) => (
                      <Them
                        key={person.characterId}
                        aria-label={person.nickname}
                      />
                    ))}
                </Cell>
                {said.map((line) => (
                  <Bubble key={line.speakerId} $mode={line.mode}>
                    {line.text}
                  </Bubble>
                ))}
              </Slot>
            );
          })}
        </Grid>
      </Board>
    </Frame>
  );
};

const Frame = styled.section<{ $follow?: boolean }>`
  position: fixed;
  z-index: 1000;
  display: flex;
  flex-direction: column;
  background: #14160f;
  color: #d6d3a3;
  border: ${(props) => (props.$follow ? '0' : '2px solid #8a8f55')};
  font-family: 'Courier New', ui-monospace, monospace;
  left: ${(props) => (props.$follow ? '0' : '50%')};
  top: ${(props) => (props.$follow ? '0' : '4rem')};
  transform: ${(props) => (props.$follow ? 'none' : 'translateX(-50%)')};
  width: ${(props) => (props.$follow ? '100%' : 'auto')};
  height: ${(props) => (props.$follow ? '100%' : 'auto')};
  max-width: ${(props) => (props.$follow ? 'none' : 'calc(100% - 2rem)')};
  max-height: ${(props) => (props.$follow ? 'none' : 'calc(100% - 12rem)')};
`;

const Bar = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  padding: 8px;
`;

const Actions = styled.div`
  display: flex;
  gap: 8px;
`;

const Title = styled.h1`
  margin: 0;
  font-size: 16px;
`;

const FromStreet = styled.p<{ $mode: SpeechMode }>`
  flex: 1;
  min-width: 0;
  margin: 0;
  overflow: hidden;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 14px;
  color: ${(props) => (props.$mode === 'shout' ? '#e10600' : '#f4f1d8')};
  font-weight: ${(props) => (props.$mode === 'shout' ? 700 : 400)};
  opacity: ${(props) => (props.$mode === 'whisper' ? 0.35 : 1)};
`;

const Board = styled.div<{ $follow?: boolean }>`
  position: relative;
  overflow: hidden;
  margin: ${(props) => (props.$follow ? '0' : '8px')};
  flex: ${(props) => (props.$follow ? '1' : 'none')};
  min-height: 0;
`;

const Grid = styled.div<{ $follow?: boolean }>`
  position: ${(props) => (props.$follow ? 'absolute' : 'relative')};
  inset: ${(props) => (props.$follow ? '0' : 'auto')};
  transform-origin: top left;
`;

const Slot = styled.div`
  position: absolute;
  width: ${HEX_WIDTH}px;
  height: ${HEX_HEIGHT}px;
`;

const Cell = styled.button<{ $element: RoomCell['element'] }>`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  padding: 0;
  border: 0;
  clip-path: polygon(20% 0, 80% 0, 100% 50%, 80% 100%, 20% 100%, 0 50%);
  background: ${(props) =>
    props.$element === CellElement.WALL
      ? '#3d4220'
      : props.$element === CellElement.GATEWAY
      ? '#e10600'
      : '#c4b483'};
  cursor: pointer;
`;

const Bubble = styled.span<{ $mode: SpeechMode }>`
  position: absolute;
  z-index: 2;
  left: 50%;
  bottom: calc(100% + 4px);
  transform: translateX(-50%);
  width: max-content;
  max-width: 10rem;
  pointer-events: none;
  text-align: center;
  font-family: 'Courier New', ui-monospace, monospace;
  font-size: 12px;
  line-height: 1.2;
  color: ${(props) => (props.$mode === 'shout' ? '#e10600' : '#f4f1d8')};
  font-weight: ${(props) => (props.$mode === 'shout' ? 700 : 400)};
  opacity: ${(props) => (props.$mode === 'whisper' ? 0.35 : 1)};
`;

const Them = styled.span`
  display: block;
  width: 8px;
  height: 8px;
  margin: ${(HEX_HEIGHT - 8) / 2}px auto 0;
  border-radius: 50%;
  background: #f4f1d8;
`;

const You = styled.span`
  display: block;
  width: 8px;
  height: 8px;
  margin: ${(HEX_HEIGHT - 8) / 2}px auto 0;
  border-radius: 50%;
  background: #14160f;
`;
