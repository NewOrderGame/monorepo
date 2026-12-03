import * as React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { StreetView } from './StreetView';

describe('StreetView', () => {
  it('lists what is nearby', () => {
    render(
      <StreetView
        lines={['Rishelievska Street', 'a tram line']}
        onLeave={jest.fn()}
      />
    );

    expect(
      screen.getByRole('heading', { name: 'Around you' })
    ).toBeInTheDocument();
    expect(screen.getByText('Rishelievska Street')).toBeInTheDocument();
    expect(screen.getByText('a tram line')).toBeInTheDocument();
  });

  it('says when nothing nearby has a name', () => {
    render(<StreetView lines={[]} onLeave={jest.fn()} />);

    expect(screen.getByText('Nothing nearby has a name.')).toBeInTheDocument();
  });

  it('leaves the reading', () => {
    const onLeave = jest.fn();
    render(<StreetView lines={['a fence']} onLeave={onLeave} />);

    fireEvent.click(screen.getByRole('button', { name: 'Leave' }));

    expect(onLeave).toHaveBeenCalledTimes(1);
  });
});
