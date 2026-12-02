// @ts-check
import 'dotenv/config';
import { startFactory, startBinWatcher, discoverStations } from '@assemblyline/lib-factory';

const stations = await discoverStations(new URL('./stations', import.meta.url));

startFactory({ stations, callerUrl: import.meta.url });
startBinWatcher();
