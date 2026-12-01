import { NextFunction, Request, Response } from '../@types';

// Captured at load, so that fake timers installed by a test don't block requests
const nativeSetTimeout = setTimeout;
const nativeSetImmediate = setImmediate;

/**
 * @internal
 * Drop the requests whose client hung up before they could be matched.
 *
 * The server often reads a request before it learns that its client is gone.
 * The timer leaves the hang up time to arrive, and the two immediates let the
 * event loop poll the sockets at least once: on a busy loop the timer alone is
 * already due before the socket is polled.
 */
export function abandonedRequest() {
  return function abandonedRequestMiddleware(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    nativeSetTimeout(() => {
      nativeSetImmediate(() => {
        nativeSetImmediate(() => {
          if (!req.socket.destroyed && !res.destroyed) {
            next();
          }
        });
      });
    }, 1);
  };
}
