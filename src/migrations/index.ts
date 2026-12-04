import * as migration_20261102_135335_initial from './20261102_135335_initial';
import * as migration_20261105_092501_pages_copy from './20261105_092501_pages_copy';
import * as migration_20261105_095318_media_alt_optional from './20261105_095318_media_alt_optional';
import * as migration_20261105_102141_gallery_viewer_copy from './20261105_102141_gallery_viewer_copy';
import * as migration_20261105_102914_seo_fields from './20261105_102914_seo_fields';
import * as migration_20261105_112701_home_phone_copy from './20261105_112701_home_phone_copy';
import * as migration_20261115_164107_dicono_di_me from './20261115_164107_dicono_di_me';
import * as migration_20261115_184909_dicono_di_me_domanda from './20261115_184909_dicono_di_me_domanda';
import * as migration_20261117_091023_portraits_orderable from './20261117_091023_portraits_orderable';
import * as migration_20261204_084431_portraits_pin_first from './20261204_084431_portraits_pin_first';
import * as migration_20261204_155809_stats from './20261204_155809_stats';

export const migrations = [
  {
    up: migration_20261102_135335_initial.up,
    down: migration_20261102_135335_initial.down,
    name: '20261102_135335_initial',
  },
  {
    up: migration_20261105_092501_pages_copy.up,
    down: migration_20261105_092501_pages_copy.down,
    name: '20261105_092501_pages_copy',
  },
  {
    up: migration_20261105_095318_media_alt_optional.up,
    down: migration_20261105_095318_media_alt_optional.down,
    name: '20261105_095318_media_alt_optional',
  },
  {
    up: migration_20261105_102141_gallery_viewer_copy.up,
    down: migration_20261105_102141_gallery_viewer_copy.down,
    name: '20261105_102141_gallery_viewer_copy',
  },
  {
    up: migration_20261105_102914_seo_fields.up,
    down: migration_20261105_102914_seo_fields.down,
    name: '20261105_102914_seo_fields',
  },
  {
    up: migration_20261105_112701_home_phone_copy.up,
    down: migration_20261105_112701_home_phone_copy.down,
    name: '20261105_112701_home_phone_copy',
  },
  {
    up: migration_20261115_164107_dicono_di_me.up,
    down: migration_20261115_164107_dicono_di_me.down,
    name: '20261115_164107_dicono_di_me',
  },
  {
    up: migration_20261115_184909_dicono_di_me_domanda.up,
    down: migration_20261115_184909_dicono_di_me_domanda.down,
    name: '20261115_184909_dicono_di_me_domanda',
  },
  {
    up: migration_20261117_091023_portraits_orderable.up,
    down: migration_20261117_091023_portraits_orderable.down,
    name: '20261117_091023_portraits_orderable',
  },
  {
    up: migration_20261204_084431_portraits_pin_first.up,
    down: migration_20261204_084431_portraits_pin_first.down,
    name: '20261204_084431_portraits_pin_first',
  },
  {
    up: migration_20261204_155809_stats.up,
    down: migration_20261204_155809_stats.down,
    name: '20261204_155809_stats'
  },
];
