// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, euint64, euint256, externalEuint64, externalEuint256, ebool} from "@fhevm/solidity/lib/FHE.sol";
import {SepoliaConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @title CryptoJournal - Encrypted Article Storage with Access Control
/// @author FHEVM dApp
/// @notice A private writing platform where articles are encrypted and access is controlled via FHE
contract CryptoJournal is SepoliaConfig {
    // Enums
    enum AccessLevel {
        Private,    // 0: Only author
        Friends,    // 1: Authorized addresses list
        Public      // 2: Public with approval required
    }

    // Structs
    struct Article {
        uint256 id;
        address author;
        euint64 encryptedTitle;     // Max 64 chars encrypted
        euint256 encryptedContent;  // Max 512 chars encrypted
        string category;            // Plain text for filtering
        uint256 createdAt;
        AccessLevel accessLevel;
        bool isActive;
    }

    struct AccessRequest {
        address requester;
        uint256 articleId;
        uint256 requestedAt;
        bool isApproved;
        bool isRejected;
    }

    // State variables
    uint256 private _articleIdCounter;
    mapping(uint256 => Article) public articles;
    mapping(address => uint256[]) public authorArticles;
    mapping(uint256 => mapping(address => bool)) public authorizedReaders; // articleId => reader => authorized
    mapping(uint256 => mapping(address => bool)) public accessRequests; // articleId => requester => requested
    mapping(uint256 => AccessRequest[]) public pendingRequests; // articleId => requests array
    mapping(address => string) public userNicknames; // Optional user nicknames

    // Events
    event ArticleCreated(uint256 indexed articleId, address indexed author, string category, AccessLevel accessLevel);
    event ArticleUpdated(uint256 indexed articleId, address indexed author);
    event ArticleDeleted(uint256 indexed articleId, address indexed author);
    event AccessGranted(uint256 indexed articleId, address indexed reader, address indexed author);
    event AccessRevoked(uint256 indexed articleId, address indexed reader, address indexed author);
    event AccessRequested(uint256 indexed articleId, address indexed requester, address indexed author);
    event AccessApproved(uint256 indexed articleId, address indexed requester, address indexed author);
    event AccessRejected(uint256 indexed articleId, address indexed requester, address indexed author);
    event NicknameSet(address indexed user, string nickname);

    // Errors
    error ArticleNotFound();
    error NotAuthorized();
    error NotAuthor();
    error ArticleNotActive();
    error AlreadyRequested();
    error RequestNotFound();
    error InvalidAccessLevel();

    // Modifiers
    modifier onlyAuthor(uint256 articleId) {
        if (articles[articleId].author != msg.sender) revert NotAuthor();
        _;
    }

    modifier articleExists(uint256 articleId) {
        if (articleId == 0 || articleId > _articleIdCounter || !articles[articleId].isActive) {
            revert ArticleNotFound();
        }
        _;
    }

    modifier canRead(uint256 articleId) {
        Article storage article = articles[articleId];
        if (!article.isActive) revert ArticleNotActive();
        
        bool hasAccess = false;
        
        // Author can always read
        if (msg.sender == article.author) {
            hasAccess = true;
        }
        // Friends level - check authorized readers
        else if (article.accessLevel == AccessLevel.Friends && authorizedReaders[articleId][msg.sender]) {
            hasAccess = true;
        }
        // Public level - check approved requests
        else if (article.accessLevel == AccessLevel.Public) {
            // Check if request was approved
            AccessRequest[] storage requests = pendingRequests[articleId];
            for (uint i = 0; i < requests.length; i++) {
                if (requests[i].requester == msg.sender && requests[i].isApproved && !requests[i].isRejected) {
                    hasAccess = true;
                    break;
                }
            }
        }
        
        if (!hasAccess) revert NotAuthorized();
        _;
    }

    /// @notice Create a new encrypted article
    /// @param titleExternal External encrypted title handle
    /// @param contentExternal External encrypted content handle
    /// @param inputProof Proof for encrypted inputs
    /// @param category Plain text category for filtering
    /// @param level Access level for the article
    function createArticle(
        externalEuint64 titleExternal,
        externalEuint256 contentExternal,
        bytes calldata inputProof,
        string calldata category,
        AccessLevel level
    ) external {
        // Convert external encrypted inputs
        euint64 encryptedTitle = FHE.fromExternal(titleExternal, inputProof);
        euint256 encryptedContent = FHE.fromExternal(contentExternal, inputProof);

        // Increment article ID
        _articleIdCounter++;
        uint256 newArticleId = _articleIdCounter;

        // Create article
        articles[newArticleId] = Article({
            id: newArticleId,
            author: msg.sender,
            encryptedTitle: encryptedTitle,
            encryptedContent: encryptedContent,
            category: category,
            createdAt: block.timestamp,
            accessLevel: level,
            isActive: true
        });

        // Add to author's article list
        authorArticles[msg.sender].push(newArticleId);

        // Set permissions
        FHE.allowThis(encryptedTitle);
        FHE.allowThis(encryptedContent);
        FHE.allow(encryptedTitle, msg.sender);
        FHE.allow(encryptedContent, msg.sender);

        emit ArticleCreated(newArticleId, msg.sender, category, level);
    }

    /// @notice Update an existing article
    /// @param articleId ID of the article to update
    /// @param titleExternal New encrypted title
    /// @param contentExternal New encrypted content
    /// @param inputProof Proof for encrypted inputs
    function updateArticle(
        uint256 articleId,
        externalEuint64 titleExternal,
        externalEuint256 contentExternal,
        bytes calldata inputProof
    ) external articleExists(articleId) onlyAuthor(articleId) {
        // Convert external encrypted inputs
        euint64 newEncryptedTitle = FHE.fromExternal(titleExternal, inputProof);
        euint256 newEncryptedContent = FHE.fromExternal(contentExternal, inputProof);

        // Update article
        articles[articleId].encryptedTitle = newEncryptedTitle;
        articles[articleId].encryptedContent = newEncryptedContent;

        // Update permissions
        FHE.allowThis(newEncryptedTitle);
        FHE.allowThis(newEncryptedContent);
        FHE.allow(newEncryptedTitle, msg.sender);
        FHE.allow(newEncryptedContent, msg.sender);

        emit ArticleUpdated(articleId, msg.sender);
    }

    /// @notice Delete an article (soft delete)
    /// @param articleId ID of the article to delete
    function deleteArticle(uint256 articleId) external articleExists(articleId) onlyAuthor(articleId) {
        articles[articleId].isActive = false;
        emit ArticleDeleted(articleId, msg.sender);
    }

    /// @notice Grant access to specific readers (for Friends level)
    /// @param articleId ID of the article
    /// @param readers Array of addresses to grant access to
    function grantAccess(uint256 articleId, address[] calldata readers) external articleExists(articleId) onlyAuthor(articleId) {
        Article storage article = articles[articleId];
        
        for (uint i = 0; i < readers.length; i++) {
            address reader = readers[i];
            if (reader != address(0) && reader != msg.sender) {
                authorizedReaders[articleId][reader] = true;
                
                // Grant FHE access to encrypted data
                FHE.allow(article.encryptedTitle, reader);
                FHE.allow(article.encryptedContent, reader);
                
                emit AccessGranted(articleId, reader, msg.sender);
            }
        }
    }

    /// @notice Revoke access from a specific reader
    /// @param articleId ID of the article
    /// @param reader Address to revoke access from
    function revokeAccess(uint256 articleId, address reader) external articleExists(articleId) onlyAuthor(articleId) {
        authorizedReaders[articleId][reader] = false;
        emit AccessRevoked(articleId, reader, msg.sender);
    }

    /// @notice Request access to a public article
    /// @param articleId ID of the article to request access to
    function requestAccess(uint256 articleId) external articleExists(articleId) {
        Article storage article = articles[articleId];
        
        if (article.accessLevel != AccessLevel.Public) revert InvalidAccessLevel();
        if (article.author == msg.sender) return; // Author doesn't need to request
        if (accessRequests[articleId][msg.sender]) revert AlreadyRequested();

        // Mark as requested
        accessRequests[articleId][msg.sender] = true;
        
        // Add to pending requests
        pendingRequests[articleId].push(AccessRequest({
            requester: msg.sender,
            articleId: articleId,
            requestedAt: block.timestamp,
            isApproved: false,
            isRejected: false
        }));

        emit AccessRequested(articleId, msg.sender, article.author);
    }

    /// @notice Approve an access request
    /// @param articleId ID of the article
    /// @param requester Address of the requester
    function approveRequest(uint256 articleId, address requester) external articleExists(articleId) onlyAuthor(articleId) {
        Article storage article = articles[articleId];
        
        // Find and approve the request
        AccessRequest[] storage requests = pendingRequests[articleId];
        bool found = false;
        
        for (uint i = 0; i < requests.length; i++) {
            if (requests[i].requester == requester && !requests[i].isApproved && !requests[i].isRejected) {
                requests[i].isApproved = true;
                found = true;
                
                // Grant FHE access
                FHE.allow(article.encryptedTitle, requester);
                FHE.allow(article.encryptedContent, requester);
                
                emit AccessApproved(articleId, requester, msg.sender);
                break;
            }
        }
        
        if (!found) revert RequestNotFound();
    }

    /// @notice Reject an access request
    /// @param articleId ID of the article
    /// @param requester Address of the requester
    function rejectRequest(uint256 articleId, address requester) external articleExists(articleId) onlyAuthor(articleId) {
        // Find and reject the request
        AccessRequest[] storage requests = pendingRequests[articleId];
        bool found = false;
        
        for (uint i = 0; i < requests.length; i++) {
            if (requests[i].requester == requester && !requests[i].isApproved && !requests[i].isRejected) {
                requests[i].isRejected = true;
                found = true;
                emit AccessRejected(articleId, requester, msg.sender);
                break;
            }
        }
        
        if (!found) revert RequestNotFound();
    }

    /// @notice Get encrypted title (requires read access)
    /// @param articleId ID of the article
    /// @return Encrypted title handle
    function getEncryptedTitle(uint256 articleId) external view canRead(articleId) returns (euint64) {
        return articles[articleId].encryptedTitle;
    }

    /// @notice Get encrypted content (requires read access)
    /// @param articleId ID of the article
    /// @return Encrypted content handle
    function getEncryptedContent(uint256 articleId) external view canRead(articleId) returns (euint256) {
        return articles[articleId].encryptedContent;
    }

    /// @notice Get article metadata (public info)
    /// @param articleId ID of the article
    /// @return id Article ID
    /// @return author Article author address
    /// @return category Article category
    /// @return createdAt Creation timestamp
    /// @return accessLevel Access level (Private/Friends/Public)
    function getArticleMetadata(uint256 articleId) external view articleExists(articleId) returns (
        uint256 id,
        address author,
        string memory category,
        uint256 createdAt,
        AccessLevel accessLevel
    ) {
        Article storage article = articles[articleId];
        return (article.id, article.author, article.category, article.createdAt, article.accessLevel);
    }

    /// @notice Get articles by author
    /// @param author Author's address
    /// @return Array of article IDs
    function getArticlesByAuthor(address author) external view returns (uint256[] memory) {
        return authorArticles[author];
    }

    /// @notice Get pending access requests for an article
    /// @param articleId ID of the article
    /// @return Array of pending requests
    function getPendingRequests(uint256 articleId) external view onlyAuthor(articleId) returns (AccessRequest[] memory) {
        return pendingRequests[articleId];
    }

    /// @notice Set user nickname
    /// @param nickname Display name for the user
    function setNickname(string calldata nickname) external {
        userNicknames[msg.sender] = nickname;
        emit NicknameSet(msg.sender, nickname);
    }

    /// @notice Check if user has read access to article
    /// @param articleId ID of the article
    /// @param user User address to check
    /// @return True if user has access
    function hasReadAccess(uint256 articleId, address user) external view articleExists(articleId) returns (bool) {
        Article storage article = articles[articleId];
        
        // Author always has access
        if (user == article.author) return true;
        
        // Friends level
        if (article.accessLevel == AccessLevel.Friends) {
            return authorizedReaders[articleId][user];
        }
        
        // Public level - check approved requests
        if (article.accessLevel == AccessLevel.Public) {
            AccessRequest[] storage requests = pendingRequests[articleId];
            for (uint i = 0; i < requests.length; i++) {
                if (requests[i].requester == user && requests[i].isApproved && !requests[i].isRejected) {
                    return true;
                }
            }
        }
        
        return false;
    }

    /// @notice Get total number of articles
    /// @return Total article count
    function getTotalArticles() external view returns (uint256) {
        return _articleIdCounter;
    }
}
