type Writing = {
  profileId?: string; privateVersion?: number; itemType?: string;
  sealedStudy?: string; note?: string;
};

export function isEncryptedWriting(profile: string, row?: Writing | null) {
  return !!row && row.profileId === profile && row.privateVersion === 1 &&
    row.itemType !== "communityPost" && (!!row.sealedStudy || !!row.note);
}
