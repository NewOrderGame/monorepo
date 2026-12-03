import * as React from 'react';
import { useEffect, useRef, useState } from 'react';
import { EncounterParticipant, NogEvent } from '@newordergame/common';
import { useAuthenticator } from '@aws-amplify/ui-react';
import { Loader } from '../components/Loader';
import { Content } from '../components/Content';
import { MessageLog } from '../components/MessageLog';
import { Connection, useConnection } from '../lib/connection';
import { EncounterSpeechLine, useSpeech } from '../lib/useSpeech';
import logger from '../lib/utils/logger';

export const EncounterPage = () => {
  logger.info('Encounter Page');
  const connection = useConnection();
  const authenticator = useAuthenticator();
  const [participants, setParticipants] = useState<EncounterParticipant[]>();
  const speech = useSpeech(connection);
  const restoreLines = useRef(speech.restore);
  restoreLines.current = speech.restore;

  useInitEncounterPage(connection, (payload) => {
    setParticipants(payload.participants);
    if (Array.isArray(payload.lines)) {
      restoreLines.current(payload.lines);
    }
  });

  const others = participants?.filter(
    (participant) => participant.characterId !== authenticator.user.username
  );

  return (
    <Content>
      {others ? (
        <>
          <h1>
            You have encountered{' '}
            {others
              ?.map((other: EncounterParticipant) => other.nickname)
              .join(', ')}
            .
          </h1>
          <form onSubmit={handleSubmit(connection)}>
            <button type="submit">Move on</button>
          </form>
          <MessageLog
            lines={speech.lines}
            overhead={speech.overhead}
            onSpeak={speech.speak}
          />
        </>
      ) : (
        <Loader />
      )}
    </Content>
  );
};

const useInitEncounterPage = (
  connection: Connection,
  onInit: (payload: {
    participants: EncounterParticipant[];
    lines?: EncounterSpeechLine[];
  }) => void
) => {
  const onInitRef = useRef(onInit);
  onInitRef.current = onInit;

  useEffect(() => {
    logger.info('Encounter Page init');

    const handle = (payload: {
      participants: EncounterParticipant[];
      lines?: EncounterSpeechLine[];
    }) => {
      onInitRef.current(payload);
    };

    connection.gameSocket.emit(NogEvent.INIT_ENCOUNTER_PAGE);
    connection.gameSocket.on(NogEvent.INIT_ENCOUNTER_PAGE, handle);

    return () => {
      logger.info('Encounter Page destroy');
      connection.gameSocket.off(NogEvent.INIT_ENCOUNTER_PAGE, handle);
    };
  }, [connection.gameSocket]);
};

const handleSubmit =
  (connection: Connection) => (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    connection.gameSocket.emit(NogEvent.EXIT_ENCOUNTER);
  };
