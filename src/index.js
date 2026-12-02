// @ts-check
import 'dotenv/config';
import { startFactory, startBinWatcher, discoverSteps, createGetHandler } from '@assemblyline/lib-factory';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const steps_dir = join(dirname(fileURLToPath(import.meta.url)), 'steps');
const steps = await discoverSteps(steps_dir);

startFactory({ getHandler: createGetHandler(steps), callerUrl: import.meta.url });
startBinWatcher();
