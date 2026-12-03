import * as React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HeardLine, MessageLog } from './MessageLog';
import { speechHoldMs } from '../lib/speech-hold';

const line = () => screen.getByRole('textbox', { name: 'Line' });

const renderLog = (onSpeak = jest.fn(), street = false) =>
  render(
    <MessageLog lines={[]} overhead={null} onSpeak={onSpeak} street={street} />
  );

describe('MessageLog', () => {
  it('asks the world to whisper, say, or shout', () => {
    const onSpeak = jest.fn();
    renderLog(onSpeak);

    userEvent.type(line(), 'quiet');
    userEvent.click(screen.getByRole('button', { name: 'Whisper' }));
    userEvent.type(line(), 'hello');
    userEvent.click(screen.getByRole('button', { name: 'Say' }));
    userEvent.type(line(), 'hey');
    userEvent.click(screen.getByRole('button', { name: 'Shout' }));

    expect(onSpeak).toHaveBeenNthCalledWith(1, 'whisper', 'quiet');
    expect(onSpeak).toHaveBeenNthCalledWith(2, 'talk', 'hello');
    expect(onSpeak).toHaveBeenNthCalledWith(3, 'shout', 'hey');
  });

  it('asks to shout on shift and whisper on alt', () => {
    const onSpeak = jest.fn();
    renderLog(onSpeak);

    fireEvent.change(line(), { target: { value: 'hey' } });
    fireEvent.keyDown(line(), { key: 'Enter', shiftKey: true });
    fireEvent.change(line(), { target: { value: 'psst' } });
    fireEvent.keyDown(line(), { key: 'Enter', altKey: true });

    expect(onSpeak).toHaveBeenNthCalledWith(1, 'shout', 'hey');
    expect(onSpeak).toHaveBeenNthCalledWith(2, 'whisper', 'psst');
  });

  it('shows a heard line above the speaker, then lets it go', () => {
    jest.useFakeTimers();
    const heard: HeardLine = {
      id: 1,
      speakerId: 'me',
      speakerName: 'Me',
      mode: 'shout',
      text: 'hey',
      delivery: 'clear',
      mine: true
    };
    const { rerender } = render(
      <MessageLog lines={[]} overhead={null} onSpeak={jest.fn()} />
    );
    rerender(
      <MessageLog lines={[heard]} overhead={heard} onSpeak={jest.fn()} />
    );

    expect(screen.getByText('You shout: hey')).toBeInTheDocument();
    expect(screen.getByText('hey')).toHaveStyle({
      color: '#e10600',
      'font-weight': '700'
    });

    act(() => {
      jest.advanceTimersByTime(speechHoldMs('hey'));
    });

    expect(screen.queryByText('hey')).not.toBeInTheDocument();
    expect(screen.getByText('You shout: hey')).toBeInTheDocument();
    jest.useRealTimers();
  });

  it('on the street only a shout is asked', () => {
    const onSpeak = jest.fn();
    renderLog(onSpeak, true);

    expect(screen.getByRole('button', { name: 'Whisper' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Say' })).toBeDisabled();
    userEvent.type(line(), 'quiet');
    fireEvent.submit(line().closest('form') as HTMLFormElement);

    expect(onSpeak).toHaveBeenCalledTimes(1);
    expect(onSpeak).toHaveBeenCalledWith('shout', 'quiet');
  });

  it('writes a shout heard from a meeting', () => {
    const heard: HeardLine = {
      id: 2,
      speakerId: 'raptorok',
      speakerName: 'raptorok',
      mode: 'shout',
      text: 'hey',
      delivery: 'clear',
      mine: false,
      encounterId: 'meet-1'
    };
    render(
      <MessageLog lines={[heard]} overhead={null} onSpeak={jest.fn()} street />
    );

    expect(
      screen.getByText('raptorok shouts from the encounter: hey')
    ).toBeInTheDocument();
  });

  it('writes a shout heard from the street', () => {
    const heard: HeardLine = {
      id: 3,
      speakerId: 'artemko',
      speakerName: 'Artemko',
      mode: 'shout',
      text: 'hey',
      delivery: 'clear',
      mine: false,
      street: true
    };
    render(<MessageLog lines={[heard]} overhead={null} onSpeak={jest.fn()} />);

    expect(
      screen.getByText('Artemko shouts from the street: hey')
    ).toBeInTheDocument();
  });

  it('does not whisper from the street', () => {
    const onSpeak = jest.fn();
    renderLog(onSpeak, true);

    fireEvent.change(line(), { target: { value: 'psst' } });
    fireEvent.keyDown(line(), { key: 'Enter', altKey: true });

    expect(onSpeak).not.toHaveBeenCalled();
  });

  it('does not ask the world to send an empty line', () => {
    const onSpeak = jest.fn();
    renderLog(onSpeak);

    userEvent.type(line(), '   ');
    userEvent.click(screen.getByRole('button', { name: 'Say' }));

    expect(onSpeak).not.toHaveBeenCalled();
  });
});
