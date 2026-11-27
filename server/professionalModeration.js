'use strict';

function assertCanPublish(status, verificationStatus) {
  if (status === 'published' && verificationStatus !== 'verified') {
    throw new Error('Verify this professional before publishing the listing');
  }
}

module.exports = { assertCanPublish };
