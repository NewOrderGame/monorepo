import * as React from 'react';
import styled from 'styled-components';

export const StreetView = ({
  lines,
  onLeave
}: {
  lines: string[];
  onLeave: () => void;
}) => {
  return (
    <Frame>
      <Bar>
        <Title>Around you</Title>
        <button type="button" onClick={onLeave}>
          Leave
        </button>
      </Bar>
      {lines.length === 0 ? (
        <Empty>Nothing nearby has a name.</Empty>
      ) : (
        <List>
          {lines.map((line) => (
            <Item key={line}>{line}</Item>
          ))}
        </List>
      )}
    </Frame>
  );
};

const Frame = styled.section`
  position: fixed;
  z-index: 1000;
  left: 50%;
  top: 4rem;
  transform: translateX(-50%);
  max-width: calc(100% - 2rem);
  max-height: calc(100% - 12rem);
  display: flex;
  flex-direction: column;
  background: #14160f;
  color: #d6d3a3;
  border: 2px solid #8a8f55;
  font-family: 'Courier New', ui-monospace, monospace;
`;

const Bar = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  padding: 8px;
`;

const Title = styled.h1`
  margin: 0;
  font-size: 16px;
`;

const List = styled.ul`
  margin: 0;
  padding: 8px 16px 12px;
  overflow: auto;
  list-style: none;
`;

const Item = styled.li`
  margin: 0 0 4px;
`;

const Empty = styled.p`
  margin: 0;
  padding: 8px 16px 12px;
`;
