import { abandonedRequest } from './abandonedRequest';
import { bodyEmpty } from './bodyEmpty';
import { bodyJson } from './bodyJson';
import { bodyRaw } from './bodyRaw';
import { bodyUrlEncoded } from './bodyUrlEncoded';
import { urlParser } from './urlParser';
import { bodyMultipartFormData } from './bodyMultipartFormData';
/**
 * @internal
 */
export const middlewares = {
  abandonedRequest,
  bodyEmpty,
  bodyJson,
  bodyUrlEncoded,
  bodyRaw,
  urlParser,
  bodyMultipartFormData,
};
