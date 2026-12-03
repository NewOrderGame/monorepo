import * as React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { CellElement, RoomSight } from '@newordergame/common';
import { fitRoomScale, followOffset, RoomView } from './RoomView';

const room: RoomSight = {
  buildingId: 1,
  width: 3,
  height: 2,
  door: { x: 1, y: 0 },
  cells: [
    { x: 0, y: 0, element: CellElement.WALL },
    { x: 1, y: 0, element: CellElement.GATEWAY },
    { x: 2, y: 0, element: CellElement.WALL },
    { x: 1, y: 1, element: CellElement.FLOOR }
  ]
};

describe('fitRoomScale', () => {
  it('keeps a small room at full size', () => {
    expect(fitRoomScale(80, 40, 1024, 768, 40)).toBe(1);
  });

  it('shrinks a room that does not fit the window', () => {
    const scale = fitRoomScale(2000, 1500, 390, 700, 40);
    const availW = 390 - 32 - 4 - 16;
    const availH = 700 - 192 - 4 - 16 - 40;

    expect(scale).toBeCloseTo(Math.min(availW / 2000, availH / 1500));
    expect(scale).toBeLessThan(1);
  });
});

describe('followOffset', () => {
  it('keeps the walker at the center and the neighbor one step away', () => {
    const here = followOffset({ x: 4, y: 4 }, { x: 4, y: 4 }, 10, 400, 300);
    const next = followOffset({ x: 4, y: 5 }, { x: 4, y: 4 }, 10, 400, 300);

    expect(here.left + 22.5 / 2).toBeCloseTo(200);
    expect(here.top + 18 / 2).toBeCloseTo(150);
    expect(next.left - here.left).toBeCloseTo(-18);
    expect(next.top - here.top).toBeCloseTo(9);
  });
});

describe('RoomView', () => {
  it('shows the room and steps onto the floor', () => {
    render(<RoomView room={room} onLeave={jest.fn()} />);

    expect(screen.getByRole('heading', { name: 'Inside' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'floor 1 1' }));

    expect(
      screen.getByRole('button', { name: 'floor 1 1' }).firstChild
    ).toBeTruthy();
  });

  it('shows a line above the person who said it', () => {
    render(
      <RoomView
        room={room}
        onLeave={jest.fn()}
        selfId="me"
        others={[
          {
            characterId: 'b',
            nickname: 'Raptor',
            cell: { x: 1, y: 1 }
          }
        ]}
        spoken={[
          { speakerId: 'me', mode: 'talk', text: 'hello' },
          { speakerId: 'b', mode: 'whisper', text: 'quiet' }
        ]}
      />
    );

    const hello = screen.getByText('hello');
    const quiet = screen.getByText('quiet');

    expect(hello).toBeInTheDocument();
    expect(quiet).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'gateway 1 0' }).parentElement
    ).toContainElement(hello);
    expect(
      screen.getByRole('button', { name: 'floor 1 1' }).parentElement
    ).toContainElement(quiet);
  });

  it('shows a shout from the street above the room', () => {
    render(
      <RoomView
        room={room}
        onLeave={jest.fn()}
        selfId="me"
        spoken={[
          {
            speakerId: 'street',
            speakerName: 'Artemko',
            mode: 'shout',
            text: 'outside',
            street: true
          }
        ]}
      />
    );

    expect(
      screen.getByText('Artemko shouts from the street: outside')
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'gateway 1 0' }).parentElement
    ).not.toContainElement(
      screen.getByText('Artemko shouts from the street: outside')
    );
  });

  it('shows leave only beside the door', () => {
    const { rerender } = render(
      <RoomView room={room} onLeave={jest.fn()} canLeave={false} />
    );

    expect(
      screen.queryByRole('button', { name: 'Leave' })
    ).not.toBeInTheDocument();

    rerender(<RoomView room={room} onLeave={jest.fn()} canLeave />);

    expect(screen.getByRole('button', { name: 'Leave' })).toBeInTheDocument();
  });

  it('offers enter while you are only looking', () => {
    const onEnter = jest.fn();
    render(<RoomView room={room} onLeave={jest.fn()} onEnter={onEnter} />);

    fireEvent.click(screen.getByRole('button', { name: 'Enter' }));

    expect(onEnter).toHaveBeenCalledTimes(1);
  });

  it('does not step through a wall', () => {
    render(<RoomView room={room} onLeave={jest.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: 'wall 0 0' }));

    expect(
      screen.getByRole('button', { name: 'gateway 1 0' }).firstChild
    ).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'wall 0 0' }).firstChild
    ).toBeNull();
  });

  it('shrinks a large room to the window', () => {
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      value: 390
    });
    Object.defineProperty(window, 'innerHeight', {
      configurable: true,
      value: 700
    });
    const wide: RoomSight = {
      buildingId: 2,
      width: 80,
      height: 60,
      door: { x: 0, y: 0 },
      cells: [
        { x: 0, y: 0, element: CellElement.GATEWAY },
        { x: 79, y: 59, element: CellElement.WALL }
      ]
    };

    render(<RoomView room={wide} onLeave={jest.fn()} />);

    const grid = screen.getByRole('button', { name: 'gateway 0 0' })
      .parentElement?.parentElement as HTMLElement;
    const scale = Number(grid.style.transform.slice('scale('.length, -1));
    const naturalWidth = Number.parseFloat(grid.style.width);

    expect(scale).toBeGreaterThan(0);
    expect(scale).toBeLessThan(1);
    expect(grid.parentElement).toHaveStyle({
      width: `${Math.ceil(naturalWidth * scale)}px`
    });
  });
});
