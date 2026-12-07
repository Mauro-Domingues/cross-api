import { CreateWebSocketProvider } from '#tools/makeProvider/webSocket';
import type { IModuleNameDTO } from '#interfaces/IModuleNameDTO';
import type { IProviderListDTO } from '#interfaces/IProviderListDTO';
import { CreateCacheProvider } from '#tools/makeProvider/cache';
import { CreateEncryptionProvider } from '#tools/makeProvider/encryption';
import { CreateHashProvider } from '#tools/makeProvider/hash';
import { CreateLeadProvider } from '#tools/makeProvider/lead';
import { CreateMailProvider } from '#tools/makeProvider/mail';
import { CreateMailTemplateProvider } from '#tools/makeProvider/mailTemplate';
import { CreateMessagingProvider } from '#tools/makeProvider/messaging';
import { CreateNotificationProvider } from '#tools/makeProvider/notification';
import { CreateQueueProvider } from '#tools/makeProvider/queue';
import { CreateStorageProvider } from '#tools/makeProvider/storage';

export class Provider {
  public readonly list: IProviderListDTO;

  public constructor(
    fatherNames?: Pick<IModuleNameDTO, 'pluralLowerModuleName'>,
  ) {
    this.list = Object.freeze<IProviderListDTO>({
      cache: {
        name: 'cache',
        description: 'CacheProvider',
        instance: () => new CreateCacheProvider(fatherNames),
        dependencies: ['ioredis@^5.6.1'],
        devDependencies: [],
      },
      encryption: {
        name: 'encryption',
        description: 'EncryptionProvider',
        instance: () => new CreateEncryptionProvider(fatherNames),
        dependencies: ['jsonwebtoken@^9.0.2', 'pem-jwk@^2.0.0'],
        devDependencies: [
          '@types/jsonwebtoken@^9.0.9',
          '@types/pem-jwk@^2.0.2',
        ],
      },
      hash: {
        name: 'hash',
        description: 'HashProvider',
        instance: () => new CreateHashProvider(fatherNames),
        dependencies: ['bcrypt@^6.0.0'],
        devDependencies: ['@types/bcrypt@^5.0.2'],
      },
      lead: {
        name: 'lead',
        description: 'LeadProvider',
        instance: () => new CreateLeadProvider(fatherNames),
        dependencies: ['axios@^1.9.0'],
        devDependencies: [],
      },
      mail: {
        name: 'mail',
        description: 'MailProvider',
        instance: () => ({
          execute: (): void => {
            new CreateMailTemplateProvider(fatherNames).execute();
            return new CreateMailProvider(fatherNames).execute();
          },
        }),
        dependencies: [
          '@aws-sdk/client-ses@^3.821.0',
          'handlebars@^4.7.8',
          'nodemailer@^7.0.3',
        ],
        devDependencies: ['@types/nodemailer@^6.4.17'],
      },
      mailTemplate: {
        name: 'mailTemplate',
        description: 'MailTemplateProvider',
        instance: () => new CreateMailTemplateProvider(fatherNames),
        dependencies: ['handlebars@^4.7.8'],
        devDependencies: [],
      },
      messaging: {
        name: 'messaging',
        description: 'MessagingProvider',
        instance: () => new CreateMessagingProvider(fatherNames),
        dependencies: ['cross-kafka@^1.0.5'],
        devDependencies: [],
      },
      notification: {
        name: 'notification',
        description: 'NotificationProvider',
        instance: () => new CreateNotificationProvider(fatherNames),
        dependencies: ['axios@^1.9.0', 'google-auth-library@^10.3.0'],
        devDependencies: [],
      },
      queue: {
        name: 'queue',
        description: 'QueueProvider',
        instance: () => new CreateQueueProvider(fatherNames),
        dependencies: ['bee-queue@^1.7.1', 'bull@^4.16.5', 'kue@^0.11.6'],
        devDependencies: ['@types/kue@^0.11.17'],
      },
      storage: {
        name: 'storage',
        description: 'StorageProvider',
        instance: () => new CreateStorageProvider(fatherNames),
        dependencies: [
          '@aws-sdk/client-s3@^3.821.0',
          'mime@^3.0.0',
          'multer@^2.0.0',
        ],
        devDependencies: ['@types/mime@^3.0.1', '@types/multer@^1.4.12'],
      },
      webSocket: {
        name: 'webSocket',
        description: 'WebSocketProvider',
        instance: () => new CreateWebSocketProvider(fatherNames),
        dependencies: ['ws@^8.20.0'],
        devDependencies: ['@types/ws@^8.18.1'],
      },
    });
  }
}
