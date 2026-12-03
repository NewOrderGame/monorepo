import * as React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MessageLog } from './MessageLog';

const line = () => screen.getByRole('textbox', { name: 'Line' });

describe('MessageLog', () => {
  it('sends from the three buttons', () => {
    render(<MessageLog />);

    userEvent.type(line(), 'quiet');
    userEvent.click(screen.getByRole('button', { name: 'Whisper' }));
    expect(screen.getByText('You whisper: quiet')).toBeInTheDocument();
    expect(screen.getByText('quiet')).toHaveStyle({ opacity: '0.35' });

    userEvent.type(line(), 'hello');
    userEvent.click(screen.getByRole('button', { name: 'Say' }));
    expect(screen.getByText('You say: hello')).toBeInTheDocument();
    expect(screen.getByText('hello')).toHaveStyle({ 'font-weight': '400' });

    userEvent.type(line(), 'hey');
    userEvent.click(screen.getByRole('button', { name: 'Shout' }));
    expect(screen.getByText('You shout: hey')).toBeInTheDocument();
    expect(screen.getByText('hey')).toHaveStyle({
      color: '#e10600',
      'font-weight': '700'
    });
  });

  it('says on enter, shouts on shift, and whispers on alt', () => {
    render(<MessageLog />);

    fireEvent.change(line(), { target: { value: 'hello' } });
    fireEvent.submit(line().closest('form') as HTMLFormElement);
    expect(screen.getByText('You say: hello')).toBeInTheDocument();

    fireEvent.change(line(), { target: { value: 'hey' } });
    fireEvent.keyDown(line(), { key: 'Enter', shiftKey: true });
    expect(screen.getByText('You shout: hey')).toBeInTheDocument();

    fireEvent.change(line(), { target: { value: 'psst' } });
    fireEvent.keyDown(line(), { key: 'Enter', altKey: true });
    expect(screen.getByText('You whisper: psst')).toBeInTheDocument();
  });

  it('does not log an empty line', () => {
    render(<MessageLog />);

    userEvent.type(line(), '   ');
    userEvent.click(screen.getByRole('button', { name: 'Say' }));

    expect(screen.queryByText(/You say/)).not.toBeInTheDocument();
  });
});
